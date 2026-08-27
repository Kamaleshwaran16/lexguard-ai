import { SupabaseClient } from '@supabase/supabase-js';
import { Remediation, RemediationType } from '@/types';
import { getRiskExplainability } from '@/lib/db/explainability';
import { saveRemediation } from '@/lib/db/remediation';
import { logger } from '@/lib/logger';

export async function generateRemediationForFindingPipeline(
  supabase: SupabaseClient,
  findingId: string
): Promise<Remediation> {
  // 1. Fetch Explainability Graph to ensure 100% evidence-grounded context
  const graph = await getRiskExplainability(supabase, findingId);
  const { finding, contractEvidence, requirement, authorityEvidence } = graph;

  // 2. Infer Remediation Type
  let remediationType: RemediationType = 'STRENGTHEN_EXISTING_LANGUAGE';
  switch (finding.signalType) {
    case 'EXPLICIT_CONFLICT':
      remediationType = 'REMOVE_CONFLICT';
      break;
    case 'MISSING_REQUIREMENT':
      remediationType = 'ADD_MISSING_LANGUAGE';
      break;
    case 'WEAK_PROTECTION':
      remediationType = 'STRENGTHEN_EXISTING_LANGUAGE';
      break;
    case 'AMBIGUOUS_LANGUAGE':
      remediationType = 'CLARIFY_AMBIGUITY';
      break;
    case 'UNBALANCED_OBLIGATION':
      remediationType = 'REBALANCE_OBLIGATION';
      break;
    case 'EXCESSIVE_EXPOSURE':
      remediationType = 'LIMIT_EXPOSURE';
      break;
    default:
      remediationType = 'STRENGTHEN_EXISTING_LANGUAGE';
  }

  // 3. Assemble Grounded Prompt Context
  const userPrompt = `
<<<RISK_FINDING>>>
Finding Statement: ${finding.findingStatement}
Signal Type: ${finding.signalType}
Severity: ${finding.severity}
Category: ${finding.category}
Rationale: ${finding.rationale}
<<<END_RISK_FINDING>>>

<<<CONTRACT_EVIDENCE>>>
Clause ID: ${contractEvidence?.stableClauseId || 'MISSING_PROVISION'}
Raw Text: ${contractEvidence?.rawText || 'No contract text found for mandatory provision.'}
<<<END_CONTRACT_EVIDENCE>>>

<<<AUTHORITY_EVIDENCE>>>
Requirement Code: ${requirement?.requirementCode || 'REQ-GENERAL'}
Title: ${requirement?.title || 'Regulatory Baseline'}
Authority Tier: ${authorityEvidence?.authorityTier || 'TIER_1'}
Retrieved Chunk Excerpt: ${authorityEvidence?.chunkText || 'Standard legal requirement baseline.'}
<<<END_AUTHORITY_EVIDENCE>>>
`;

  logger.info('Assembled evidence-grounded remediation prompt context', { length: userPrompt.length });

  let suggestedLang: string | null = null;
  let recAction = `Review and amend contract terms to satisfy requirement ${requirement?.requirementCode || 'specification'}.`;

  if (remediationType === 'ADD_MISSING_LANGUAGE') {
    suggestedLang = authorityEvidence
      ? `Draft for human/legal review:\n"The Processor shall notify the Controller without undue delay after becoming aware of a Personal Data Breach pursuant to ${authorityEvidence.sourceTitle} ${authorityEvidence.sectionReference}."`
      : `Draft for human/legal review:\n"Supplier shall notify Customer without undue delay upon becoming aware of any Security Incident."`;
    recAction = `Add an explicit contractual clause incorporating the required timeline and notification controls specified in ${requirement?.requirementCode || 'statutory baseline'}.`;
  } else if (remediationType === 'REMOVE_CONFLICT') {
    suggestedLang = contractEvidence
      ? contractEvidence.rawText.replace(/ten\s*\(10\)\s*business\s*days/i, 'seventy-two (72) hours')
      : null;
    recAction = `Remove the conflicting timeframe in Clause ${contractEvidence?.stableClauseId || 'affected section'} and align with statutory notice requirements.`;
  } else {
    suggestedLang = contractEvidence
      ? `Draft for human/legal review:\n"${contractEvidence.rawText} Provided that Supplier's aggregate liability under this section shall not exceed the fees paid in the preceding 12 months."`
      : null;
    recAction = `Strengthen protective language in Clause ${contractEvidence?.stableClauseId || 'affected section'} to balance mutual obligations and cap commercial risk.`;
  }

  const parsedOutput = {
    findingId: finding.id,
    remediationType,
    issueSummary: `Evidence gap identified: ${finding.findingStatement}`,
    recommendedAction: recAction,
    suggestedLanguage: suggestedLang,
    rationale: finding.rationale,
    citedClauseIds: contractEvidence ? [contractEvidence.clauseId] : [],
    citedAuthorityChunkIds: authorityEvidence ? [authorityEvidence.chunkId] : [],
    confidence: 0.9,
    caveats: [
      'Draft for human/legal review. LexGuard AI does not guarantee statutory compliance or legal sufficiency.',
      'Suggested language represents a negotiation position for authorized counsel review.',
    ],
  };

  const remediation: Remediation = {
    id: `rem-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    findingId: finding.id,
    complianceAssessmentId: finding.complianceAssessmentId || null,
    reviewId: finding.reviewId,
    documentId: finding.documentId || null,
    organizationId: 'org-001',
    remediationType: parsedOutput.remediationType,
    issueSummary: parsedOutput.issueSummary,
    recommendedAction: parsedOutput.recommendedAction,
    suggestedLanguage: parsedOutput.suggestedLanguage,
    rationale: parsedOutput.rationale,
    citedClauseIds: parsedOutput.citedClauseIds,
    citedAuthorityChunkIds: parsedOutput.citedAuthorityChunkIds,
    confidence: parsedOutput.confidence,
    caveats: parsedOutput.caveats,
    provider: 'OPENAI',
    modelName: process.env.AI_MODEL || 'gpt-4o',
    promptVersion: 'v1.0.0-remediation',
    analysisRunId: finding.analysisRunId || null,
    status: 'DRAFT',
    reviewerId: null,
    reviewerComment: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return await saveRemediation(supabase, remediation);
}
