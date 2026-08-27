import { SupabaseClient } from '@supabase/supabase-js';
import {
  ComplianceAssessment,
  ComplianceRequirement,
  RetrievedKnowledgeChunk,
} from '@/types';
import { getLLMProvider } from './provider';
import { COMPLIANCE_ASSESSMENT_SYSTEM_PROMPT, buildComplianceAssessmentPrompt } from './prompts/compliance';
import { ComplianceAssessmentOutputSchema } from './schemas/compliance';
import { evaluateDeterministicApplicability } from './compliance/applicability';
import { filterCandidateClausesForRequirement, ExtractedContractClause } from './compliance/matcher';
import { validateComplianceOutputAndEnforceInvariants, RawAIComplianceOutput } from './compliance/validator';
import { retrieveRelevantKnowledge } from '@/lib/rag/retrieval';
import { getDocumentById } from '@/lib/db/documents';
import { getDocumentClauses } from '@/lib/db/document-structure';
import { listActiveComplianceRequirements, saveComplianceAssessmentRecord } from '@/lib/db/compliance';
import { BASELINE_COMPLIANCE_REQUIREMENTS } from '@/config/compliance-requirements';
import { AI_CONFIG } from '@/config/ai';
import { logger } from '@/lib/logger';
import { ValidationError } from '@/lib/errors';

export interface ComplianceAnalysisPipelineResult {
  analysisRunId: string;
  requirementsAttempted: number;
  requirementsCompleted: number;
  requirementsFailed: number;
  executionTimeMs: number;
  assessments: ComplianceAssessment[];
}

export async function analyzeReviewCompliancePipeline(
  supabase: SupabaseClient,
  documentId: string,
  reviewId: string,
  providerOverride?: string
): Promise<ComplianceAnalysisPipelineResult> {
  const startTime = Date.now();

  // 1. Fetch Target Document & Contract Clauses
  await getDocumentById(supabase, documentId);
  const clauses = await getDocumentClauses(supabase, documentId);

  if (!clauses || clauses.length === 0) {
    throw new ValidationError('Cannot perform compliance analysis on a document with zero segmented clauses.');
  }

  // Map to ExtractedContractClause interface
  const candidateClauses: ExtractedContractClause[] = clauses.map((c) => ({
    id: c.id,
    stableClauseId: c.stableClauseId,
    rawText: c.rawText,
    pageStart: c.pageStart,
    pageEnd: c.pageEnd,
    classifiedCategory: c.classifiedCategory,
  }));

  // 2. Fetch Review Metadata & Active Compliance Requirements
  const { data: reviewData } = await supabase
    .from('reviews')
    .select(`
      title,
      profile_id,
      review_profiles (
        jurisdiction,
        contract_type
      )
    `)
    .eq('id', reviewId)
    .maybeSingle();

  const typedReviewData = reviewData as {
    title?: string;
    profile_id?: string;
    review_profiles?: { jurisdiction?: string; contract_type?: string };
  } | null;

  const reviewJurisdiction = typedReviewData?.review_profiles?.jurisdiction || 'EU-GDPR';
  const contractType = typedReviewData?.review_profiles?.contract_type || 'VENDOR_AGREEMENT';
  const reviewTitle = typedReviewData?.title || 'Legal Document Review';

  let requirements = await listActiveComplianceRequirements(supabase, typedReviewData?.profile_id);
  if (!requirements || requirements.length === 0) {
    requirements = BASELINE_COMPLIANCE_REQUIREMENTS;
  }

  // 3. Create Analysis Run Audit Record
  const activeProvider = providerOverride || process.env.AI_PROVIDER || 'mock';
  const activeModel = process.env.AI_MODEL || AI_CONFIG.models.openai.primary;
  const runId = `run-comp-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  try {
    await supabase.from('analysis_runs').insert({
      id: runId,
      review_id: reviewId,
      document_id: documentId,
      model_provider: activeProvider.toUpperCase(),
      model_name: activeModel,
      prompt_version: 'v1.0.0-compliance',
      knowledge_base_version: 'v1.0.0-gdpr-procurement',
      status: 'RUNNING',
      clauses_attempted: requirements.length,
      started_at: new Date().toISOString(),
    });
  } catch (err: unknown) {
    logger.warn('Failed to insert analysis_run record into DB', { error: String(err) });
  }

  // 4. Resolve Active LLM Provider
  const llmProvider = await getLLMProvider(providerOverride);

  // 5. Execute Compliance Evaluations with Server-Side Concurrency Cap = 3
  const concurrencyCap = 3;
  let completedCount = 0;
  let failedCount = 0;
  const assessments: ComplianceAssessment[] = [];

  for (let i = 0; i < requirements.length; i += concurrencyCap) {
    const batch = requirements.slice(i, i + concurrencyCap);
    const batchPromises = batch.map(async (req) => {
      try {
        const assessment = await evaluateSingleRequirement(
          supabase,
          req,
          candidateClauses,
          { jurisdiction: reviewJurisdiction, contractType, reviewTitle },
          reviewId,
          documentId,
          runId,
          llmProvider
        );
        return { success: true, assessment };
      } catch (err: unknown) {
        logger.error(`Compliance analysis failed for requirement ${req.requirementCode}`, {
          error: String(err),
        });
        return { success: false, requirementId: req.id, error: String(err) };
      }
    });

    const batchResults = await Promise.all(batchPromises);

    batchResults.forEach((res) => {
      if (res.success && res.assessment) {
        completedCount++;
        assessments.push(res.assessment);
      } else {
        failedCount++;
      }
    });

    // Update progress on analysis_runs
    try {
      await supabase
        .from('analysis_runs')
        .update({
          clauses_completed: completedCount,
          clauses_failed: failedCount,
        })
        .eq('id', runId);
    } catch {
      // Ignore transient progress update errors
    }
  }

  const executionTimeMs = Date.now() - startTime;

  // 6. Complete Analysis Run
  try {
    await supabase
      .from('analysis_runs')
      .update({
        status: failedCount === 0 ? 'COMPLETED' : 'PARTIAL',
        execution_time_ms: executionTimeMs,
      })
      .eq('id', runId);
  } catch {
    // Ignore transient audit log update errors
  }

  return {
    analysisRunId: runId,
    requirementsAttempted: requirements.length,
    requirementsCompleted: completedCount,
    requirementsFailed: failedCount,
    executionTimeMs,
    assessments,
  };
}

async function evaluateSingleRequirement(
  supabase: SupabaseClient,
  req: ComplianceRequirement,
  allClauses: ExtractedContractClause[],
  reviewCtx: { jurisdiction: string; contractType: string; reviewTitle: string },
  reviewId: string,
  documentId: string,
  analysisRunId: string,
  llmProvider: { id: string }
): Promise<ComplianceAssessment> {
  // Stage 1: Deterministic Applicability
  const detApplicability = evaluateDeterministicApplicability(req, reviewCtx);
  if (detApplicability === 'NOT_APPLICABLE') {
    const notAppRecord = await saveComplianceAssessmentRecord(supabase, {
      reviewId,
      documentId,
      requirementId: req.id,
      analysisRunId,
      status: 'NOT_APPLICABLE',
      applicability: 'NOT_APPLICABLE',
      evidenceCoverage: 'NONE',
      confidence: 1.0,
      rationale: `Requirement ${req.requirementCode} is deterministically not applicable to contract type '${reviewCtx.contractType}' under jurisdiction '${reviewCtx.jurisdiction}'.`,
      contractEvidence: [],
      authorityEvidence: [],
      missingElements: [],
      uncertainties: [],
      humanStatus: 'UNREVIEWED',
      reviewerComment: null,
      reviewerId: null,
    });
    return notAppRecord;
  }

  // Stage 2: Candidate Clause Narrowing (Phase 5 Taxonomy)
  const candidateClauses = filterCandidateClausesForRequirement(allClauses, req);

  // Stage 3: Phase 6 Hybrid RAG Retrieval (Top-5 RAG Evidence Chunks)
  let retrievedAuthorityChunks: RetrievedKnowledgeChunk[] = [];
  try {
    retrievedAuthorityChunks = await retrieveRelevantKnowledge(
      supabase,
      `${req.title} ${req.sectionReference} ${req.requirementText}`,
      { jurisdiction: req.jurisdiction, topK: 5 }
    );
  } catch (err: unknown) {
    logger.warn(`RAG retrieval failed for ${req.requirementCode}`, { error: String(err) });
  }

  // Stage 4: LLM Inference with Zod Validation
  let rawOutput: RawAIComplianceOutput;
  if (llmProvider.id === 'mock') {
    // Deterministic Mock Output for offline testing
    const hasMatch = candidateClauses.length > 0;
    rawOutput = {
      requirementId: req.id,
      applicability: 'APPLICABLE',
      status: hasMatch ? 'SATISFIED' : 'INSUFFICIENT_EVIDENCE',
      evidenceCoverage: hasMatch ? 'FULL' : 'NONE',
      confidence: hasMatch ? 0.92 : 0.5,
      rationale: hasMatch
        ? `Contract clause ${candidateClauses[0].stableClauseId} adequately satisfies requirement ${req.requirementCode}.`
        : `No contractual evidence found in document text addressing requirement ${req.requirementCode}.`,
      citedClauseIds: hasMatch ? [candidateClauses[0].id] : [],
      citedAuthorityChunkIds: retrievedAuthorityChunks.length > 0 ? [retrievedAuthorityChunks[0].chunkId] : [],
      missingElements: hasMatch ? [] : ['Mandatory clause text missing from contract'],
      uncertainties: [],
    };
  } else {
    // Production LLM Call
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new ValidationError('OPENAI_API_KEY environment variable missing.');
    }

    const userPrompt = buildComplianceAssessmentPrompt(req, candidateClauses, retrievedAuthorityChunks);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gpt-4o',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: COMPLIANCE_ASSESSMENT_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenAI API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('OpenAI returned empty message content for compliance assessment.');
    }

    const parsedJson = JSON.parse(content);
    rawOutput = ComplianceAssessmentOutputSchema.parse(parsedJson);
  }

  // Stage 5: Application-Level Citation Verification & Hard Absence Invariant Enforcement
  const validated = validateComplianceOutputAndEnforceInvariants(
    rawOutput,
    candidateClauses,
    retrievedAuthorityChunks
  );

  // Stage 6: Database Persistence
  const savedAssessment = await saveComplianceAssessmentRecord(supabase, {
    reviewId,
    documentId,
    requirementId: req.id,
    analysisRunId,
    status: validated.status,
    applicability: validated.applicability,
    evidenceCoverage: validated.evidenceCoverage,
    confidence: validated.confidence,
    rationale: validated.rationale,
    contractEvidence: validated.contractEvidence,
    authorityEvidence: validated.authorityEvidence,
    missingElements: validated.missingElements,
    uncertainties: validated.uncertainties,
    humanStatus: 'UNREVIEWED',
    reviewerComment: null,
    reviewerId: null,
  });

  savedAssessment.requirement = req;
  return savedAssessment;
}
