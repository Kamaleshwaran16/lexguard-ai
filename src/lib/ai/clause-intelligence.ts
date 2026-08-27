import { SupabaseClient } from '@supabase/supabase-js';
import { getLLMProvider } from './provider';
import { PROMPT_VERSION_KEY, PROMPT_VERSION_NUM } from './prompts/clause-intelligence';
import { getDocumentClauses } from '@/lib/db/document-structure';
import { upsertClauseIntelligenceRecord } from '@/lib/db/clause-intelligence';
import { logger } from '@/lib/logger';
import { AuthorizationError, NotFoundError, ValidationError } from '@/lib/errors';
import { ClauseIntelligence } from '@/types';

export interface ClauseAnalysisPipelineResult {
  analysisRunId: string;
  documentId: string;
  totalClauses: number;
  completedClauses: number;
  failedClauses: number;
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED';
  totalPromptTokens: number;
  totalCompletionTokens: number;
  executionTimeMs: number;
}

/**
 * Orchestrates Phase 5 AI Clause Intelligence pipeline for all clauses in a document.
 * Deployment-safe bounded server-side execution (concurrency 3) with real-time DB progress updates.
 */
export async function analyzeDocumentClausesPipeline(
  supabase: SupabaseClient,
  documentId: string,
  reviewId: string
): Promise<ClauseAnalysisPipelineResult> {
  const startTime = Date.now();

  // 1. Session and Tenant Verification
  const { data: authData, error: authErr } = await supabase.auth.getUser();
  if (authErr || !authData.user) {
    throw new AuthorizationError('Authentication required to perform clause AI analysis.');
  }

  // 2. RLS Tenant Ownership Verification via Review
  const { data: reviewData, error: reviewErr } = await supabase
    .from('reviews')
    .select('id, organization_id')
    .eq('id', reviewId)
    .single();

  if (reviewErr || !reviewData) {
    throw new NotFoundError('Review', reviewId);
  }

  // 3. Fetch Document Clauses
  const clauses = await getDocumentClauses(supabase, documentId);
  if (clauses.length === 0) {
    throw new ValidationError('Document contains no extracted clauses to analyze. Complete Phase 4 document structure extraction first.');
  }

  // 4. Resolve Prompt Version Record
  const { data: promptVerRow } = await supabase
    .from('prompt_versions')
    .select('id')
    .eq('prompt_key', PROMPT_VERSION_KEY)
    .eq('version', PROMPT_VERSION_NUM)
    .maybeSingle();

  const promptVersionId = promptVerRow?.id || null;

  // 5. Instantiate LLM Provider
  const provider = await getLLMProvider();

  // 6. Create Initial analysis_runs Record
  const { data: runData, error: runErr } = await supabase
    .from('analysis_runs')
    .insert({
      review_id: reviewId,
      document_id: documentId,
      model_provider: provider.id,
      model_name: provider.modelName,
      prompt_version: PROMPT_VERSION_NUM,
      knowledge_base_version: null,
      total_prompt_tokens: 0,
      total_completion_tokens: 0,
      execution_time_ms: 0,
      status: 'RUNNING',
      clauses_attempted: clauses.length,
      clauses_completed: 0,
      clauses_failed: 0,
      started_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (runErr || !runData) {
    logger.error('Failed to create analysis_runs record', runErr, { reviewId, documentId });
    throw new AuthorizationError('Failed to initialize AI analysis run.');
  }

  const analysisRunId = runData.id;
  logger.info('Initialized Clause AI Analysis Run', { analysisRunId, clausesCount: clauses.length, provider: provider.id });

  let completedClauses = 0;
  let failedClauses = 0;
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;

  // Concurrency limit = 3
  const concurrencyLimit = 3;
  for (let i = 0; i < clauses.length; i += concurrencyLimit) {
    const chunk = clauses.slice(i, i + concurrencyLimit);

    await Promise.all(
      chunk.map(async (clause) => {
        try {
          // Input length sanity check
          const clauseText = clause.rawText.slice(0, 4000); // max 4000 chars per clause

          const result = await provider.analyzeClause({
            clauseId: clause.id,
            rawText: clauseText,
            sectionTitle: clause.sectionTitle || undefined,
            sectionNumber: clause.sectionNumber || undefined,
          });

          if (result.promptTokens) totalPromptTokens += result.promptTokens;
          if (result.completionTokens) totalCompletionTokens += result.completionTokens;

          await upsertClauseIntelligenceRecord(supabase, {
            clauseId: clause.id,
            analysisRunId,
            promptVersionId,
            category: result.output.category,
            clauseType: result.output.clauseType,
            confidence: result.output.confidence,
            attributes: result.output.attributes,
            processingStatus: 'COMPLETED',
            provider: provider.id,
            modelName: provider.modelName,
          });

          completedClauses++;
        } catch (err: unknown) {
          failedClauses++;
          const msg = err instanceof Error ? err.message : 'Clause analysis failed';
          logger.warn('Individual clause classification failed', { clauseId: clause.id, error: msg });

          // Persist failed clause status in clause_intelligence
          try {
            await upsertClauseIntelligenceRecord(supabase, {
              clauseId: clause.id,
              analysisRunId,
              promptVersionId,
              category: 'scope', // fallback category
              clauseType: 'obligation',
              confidence: 0.0,
              attributes: {
                containsDataProcessing: false,
                containsSecurityObligation: false,
                containsRetentionRequirement: false,
                containsDeletionRequirement: false,
                containsAuditRight: false,
                containsSubcontractingProvision: false,
                containsLiabilityAllocation: false,
                containsIndemnity: false,
                containsTerminationRight: false,
                containsIPOwnership: false,
              },
              processingStatus: 'FAILED',
              errorMessage: msg,
              provider: provider.id,
              modelName: provider.modelName,
            });
          } catch {
            // Ignore DB fallback save errors
          }
        }

        // Update database progress after each completed or failed clause
        await supabase
          .from('analysis_runs')
          .update({
            clauses_completed: completedClauses,
            clauses_failed: failedClauses,
            total_prompt_tokens: totalPromptTokens,
            total_completion_tokens: totalCompletionTokens,
          })
          .eq('id', analysisRunId);
      })
    );
  }

  // 7. Calculate Final Analysis Run Status
  let finalStatus: 'COMPLETED' | 'PARTIAL' | 'FAILED' = 'COMPLETED';
  if (failedClauses > 0 && completedClauses > 0) {
    finalStatus = 'PARTIAL';
  } else if (failedClauses > 0 && completedClauses === 0) {
    finalStatus = 'FAILED';
  }

  const durationMs = Date.now() - startTime;

  // 8. Update Final analysis_runs Record
  await supabase
    .from('analysis_runs')
    .update({
      status: finalStatus,
      execution_time_ms: durationMs,
      clauses_completed: completedClauses,
      clauses_failed: failedClauses,
      total_prompt_tokens: totalPromptTokens,
      total_completion_tokens: totalCompletionTokens,
    })
    .eq('id', analysisRunId);

  logger.info('Completed Clause AI Analysis Pipeline', {
    analysisRunId,
    status: finalStatus,
    completedClauses,
    failedClauses,
    durationMs,
  });

  return {
    analysisRunId,
    documentId,
    totalClauses: clauses.length,
    completedClauses,
    failedClauses,
    status: finalStatus,
    totalPromptTokens,
    totalCompletionTokens,
    executionTimeMs: durationMs,
  };
}

/**
 * Single clause analysis function for inspecting individual clauses.
 */
export async function analyzeClause(
  supabase: SupabaseClient,
  clauseId: string
): Promise<ClauseIntelligence> {
  const { data: clauseData, error: clauseErr } = await supabase
    .from('clauses')
    .select('*, document_sections(heading_title, section_number)')
    .eq('id', clauseId)
    .single();

  if (clauseErr || !clauseData) {
    throw new NotFoundError('Clause', clauseId);
  }

  const provider = await getLLMProvider();
  const result = await provider.analyzeClause({
    clauseId,
    rawText: clauseData.raw_text,
    sectionTitle: clauseData.document_sections?.heading_title,
    sectionNumber: clauseData.document_sections?.section_number,
  });

  return upsertClauseIntelligenceRecord(supabase, {
    clauseId,
    analysisRunId: null,
    promptVersionId: null,
    category: result.output.category,
    clauseType: result.output.clauseType,
    confidence: result.output.confidence,
    attributes: result.output.attributes,
    processingStatus: 'COMPLETED',
    provider: provider.id,
    modelName: provider.modelName,
  });
}
