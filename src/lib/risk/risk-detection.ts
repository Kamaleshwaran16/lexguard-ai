import { SupabaseClient } from '@supabase/supabase-js';
import { RiskEngineCalculationResult } from '@/types';
import { getComplianceAssessmentsByReviewId } from '@/lib/db/compliance';
import { listClauseIntelligenceForReview } from '@/lib/db/clause-intelligence';
import { getDocumentClauses } from '@/lib/db/document-structure';
import { generateRiskSignalsFromAssessmentsAndClauses } from './signal-generator';
import { calculateRiskScore } from './risk-engine';
import { saveRiskFindingsBatch, updateReviewRiskScores } from '@/lib/db/risk';
import { logger } from '@/lib/logger';

export async function executeRiskDetectionPipeline(
  supabase: SupabaseClient,
  reviewId: string,
  documentId: string
): Promise<RiskEngineCalculationResult> {
  // 1. Fetch Phase 7 Compliance Assessments
  const assessments = await getComplianceAssessmentsByReviewId(supabase, reviewId);

  // 2. Fetch Document Clauses & Phase 5 Clause Intelligence
  const clauses = await getDocumentClauses(supabase, documentId);
  const clauseIntelligence = await listClauseIntelligenceForReview(supabase, reviewId);

  const clauseRefs = clauses.map((c) => ({
    id: c.id,
    stableClauseId: c.stableClauseId,
    rawText: c.rawText,
    classifiedCategory: c.classifiedCategory,
  }));

  // 3. Derive Risk Signals
  const riskFindings = generateRiskSignalsFromAssessmentsAndClauses(
    reviewId,
    documentId,
    assessments,
    clauseIntelligence,
    clauseRefs
  );

  // 4. Calculate Deterministic Risk Score
  const calculationResult = calculateRiskScore({
    reviewId,
    findings: riskFindings,
  });

  // 5. Persist Risk Findings & Update Review Overall Score
  await saveRiskFindingsBatch(supabase, reviewId, calculationResult.findings);
  await updateReviewRiskScores(supabase, reviewId, calculationResult);

  logger.info(`Risk Detection Pipeline completed for review ${reviewId}`, {
    overallRiskScore: calculationResult.overallRiskScore,
    riskBand: calculationResult.riskBand,
    findingsCount: calculationResult.totalFindingsCount,
  });

  return calculationResult;
}
