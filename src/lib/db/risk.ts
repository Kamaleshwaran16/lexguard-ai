import { SupabaseClient } from '@supabase/supabase-js';
import { Finding, FindingSeverity, IssueType, RiskSignalType, FindingStatus, RiskEngineCalculationResult } from '@/types';
import { calculateRiskScore } from '@/lib/risk/risk-engine';
import { updateReviewInMemory } from '@/lib/db/reviews';
import { logger } from '@/lib/logger';

const memoryFindings: Finding[] = [
  {
    id: 'f-001-gdpr-breach',
    reviewId: 'rev-001-gdpr-dpa',
    documentId: 'doc-001-sample',
    primaryClauseId: 'c-001-breach-notice',
    complianceAssessmentId: 'ca-001-gdpr-33',
    analysisRunId: 'run-001-sample',
    category: 'data_protection',
    issueType: 'conflict',
    signalType: 'EXPLICIT_CONFLICT',
    severity: 'CRITICAL',
    scoreContribution: 19.5,
    confidence: 0.95,
    findingStatement: 'Processor breach notification timeline (10 business days) explicitly conflicts with GDPR Article 33(2) (without undue delay / 72 hours).',
    rationale: 'Clause 12.4 specifies notice within 10 business days of confirmation, exceeding GDPR Article 33 statutory requirement.',
    recommendation: 'Amend notification timeline in Clause 12.4 to requiring notice without undue delay and no later than 72 hours after becoming aware.',
    status: 'NEW',
    remediationDraft: null,
    prioritizationScore: 95,
    scoringVersion: 'v1.0.0',
    isVerified: true,
    originalSeverity: null,
    originalScoreContribution: null,
    overriddenBy: null,
    overrideReason: null,
    overriddenAt: null,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'f-002-liability-cap',
    reviewId: 'rev-001-gdpr-dpa',
    documentId: 'doc-001-sample',
    primaryClauseId: 'c-002-liability',
    complianceAssessmentId: 'ca-002-liability-cap',
    analysisRunId: 'run-001-sample',
    category: 'liability',
    issueType: 'exposure',
    signalType: 'EXCESSIVE_EXPOSURE',
    severity: 'HIGH',
    scoreContribution: 12.0,
    confidence: 0.88,
    findingStatement: 'Uncapped liability for data protection indemnification claims creates excessive financial exposure.',
    rationale: 'Section 15.2 excludes data protection indemnities from the general aggregate liability cap.',
    recommendation: 'Negotiate a super-cap (e.g. 2x annual fees) for data protection indemnification claims.',
    status: 'NEW',
    remediationDraft: null,
    prioritizationScore: 82,
    scoringVersion: 'v1.0.0',
    isVerified: true,
    originalSeverity: null,
    originalScoreContribution: null,
    overriddenBy: null,
    overrideReason: null,
    overriddenAt: null,
    createdAt: new Date().toISOString(),
  },
];

export async function saveRiskFindingsBatch(
  supabase: SupabaseClient,
  reviewId: string,
  findings: Finding[]
): Promise<Finding[]> {
  if (!findings || findings.length === 0) return [];

  try {
    const payload = findings.map((f) => ({
      id: f.id,
      review_id: reviewId,
      document_id: f.documentId || null,
      primary_clause_id: f.primaryClauseId || null,
      compliance_assessment_id: f.complianceAssessmentId || null,
      category: f.category,
      issue_type: f.issueType,
      signal_type: f.signalType || 'COMPLIANCE_GAP',
      severity: f.severity,
      score_contribution: f.scoreContribution || 0.0,
      confidence: f.confidence,
      finding_statement: f.findingStatement,
      rationale: f.rationale,
      recommendation: f.recommendation,
      status: f.status || 'NEW',
      prioritization_score: f.prioritizationScore || 0,
      scoring_version: f.scoringVersion || 'v1.0.0',
      is_verified: f.isVerified !== false,
      original_severity: f.originalSeverity || f.severity,
      original_score_contribution: f.originalScoreContribution || f.scoreContribution || 0.0,
      created_at: f.createdAt || new Date().toISOString(),
    }));

    const { data, error } = await supabase
      .from('findings')
      .upsert(payload, { onConflict: 'id' })
      .select('*');

    if (!error && data) {
      const mapped = data.map(mapFindingRow);
      mapped.forEach((m) => memoryFindings.push(m));
      return mapped;
    }
  } catch (err: unknown) {
    logger.warn('Failed to insert findings into DB, caching in memory', { error: String(err) });
  }

  findings.forEach((f) => memoryFindings.push(f));
  return findings;
}

export async function updateReviewRiskScores(
  supabase: SupabaseClient,
  reviewId: string,
  calc: RiskEngineCalculationResult
): Promise<void> {
  try {
    await supabase
      .from('reviews')
      .update({
        overall_risk_score: calc.overallRiskScore,
        risk_band: calc.riskBand,
        category_scores: JSON.stringify(calc.categoryScores),
        dominant_risk_triggers: JSON.stringify(calc.dominantRiskTriggers),
        scoring_version: calc.scoringVersion,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reviewId);
  } catch (err: unknown) {
    logger.warn('Failed to update review risk score in DB', { error: String(err) });
  }

  // Always sync to in-memory review record so page renders reflect the recalculated score
  updateReviewInMemory(reviewId, {
    overallRiskScore: calc.overallRiskScore,
    riskBand: calc.riskBand,
  });
}

export async function getRiskFindingsByReviewId(
  supabase: SupabaseClient,
  reviewId: string
): Promise<Finding[]> {
  try {
    const { data, error } = await supabase
      .from('findings')
      .select('*')
      .eq('review_id', reviewId)
      .order('score_contribution', { ascending: false });

    if (!error && data && data.length > 0) {
      return data.map(mapFindingRow);
    }
  } catch (err: unknown) {
    logger.warn('Failed to fetch findings from DB, returning in-memory fallback', { error: String(err) });
  }

  return memoryFindings.filter((f) => f.reviewId === reviewId);
}

export async function overrideRiskFindingSeverity(
  supabase: SupabaseClient,
  findingId: string,
  newSeverity: FindingSeverity,
  reason: string,
  reviewerId?: string | null
): Promise<Finding | null> {
  const now = new Date().toISOString();

  try {
    const { data: existing } = await supabase.from('findings').select('*').eq('id', findingId).single();
    if (existing) {
      const originalSev = existing.original_severity || existing.severity;
      const originalScore = existing.original_score_contribution || existing.score_contribution;

      const { data, error } = await supabase
        .from('findings')
        .update({
          severity: newSeverity,
          original_severity: originalSev,
          original_score_contribution: originalScore,
          override_reason: reason,
          overridden_by: reviewerId || null,
          overridden_at: now,
          status: 'EDITED',
        })
        .eq('id', findingId)
        .select('*')
        .single();

      if (!error && data) {
        const mapped = mapFindingRow(data);
        // Recalculate review overall score deterministically
        const reviewFindings = await getRiskFindingsByReviewId(supabase, mapped.reviewId);
        const recalc = calculateRiskScore({ reviewId: mapped.reviewId, findings: reviewFindings });
        await updateReviewRiskScores(supabase, mapped.reviewId, recalc);
        return mapped;
      }
    }
  } catch (err: unknown) {
    logger.warn('Failed to override finding severity in DB', { error: String(err) });
  }

  const match = memoryFindings.find((f) => f.id === findingId);
  if (match) {
    if (!match.originalSeverity) match.originalSeverity = match.severity;
    match.severity = newSeverity;
    match.overrideReason = reason;
    match.overriddenBy = reviewerId || null;
    match.overriddenAt = now;
    match.status = 'EDITED';
    return match;
  }

  return null;
}

function mapFindingRow(row: Record<string, unknown>): Finding {
  return {
    id: String(row.id),
    reviewId: String(row.review_id),
    documentId: row.document_id ? String(row.document_id) : null,
    primaryClauseId: row.primary_clause_id ? String(row.primary_clause_id) : null,
    complianceAssessmentId: row.compliance_assessment_id ? String(row.compliance_assessment_id) : null,
    analysisRunId: row.analysis_run_id ? String(row.analysis_run_id) : null,
    category: String(row.category),
    issueType: (row.issue_type as IssueType) || 'compliance_gap',
    signalType: (row.signal_type as RiskSignalType) || 'MISSING_REQUIREMENT',
    severity: row.severity as FindingSeverity,
    scoreContribution: Number(row.score_contribution || 0.0),
    confidence: Number(row.confidence || 0.0),
    findingStatement: String(row.finding_statement),
    rationale: String(row.rationale),
    recommendation: String(row.recommendation),
    status: (row.status as FindingStatus) || 'NEW',
    remediationDraft: row.remediation_draft ? String(row.remediation_draft) : null,
    prioritizationScore: Number(row.prioritization_score || 0),
    scoringVersion: String(row.scoring_version || 'v1.0.0'),
    isVerified: Boolean(row.is_verified ?? true),
    originalSeverity: row.original_severity ? (row.original_severity as FindingSeverity) : null,
    originalScoreContribution: row.original_score_contribution ? Number(row.original_score_contribution) : null,
    overriddenBy: row.overridden_by ? String(row.overridden_by) : null,
    overrideReason: row.override_reason ? String(row.override_reason) : null,
    overriddenAt: row.overridden_at ? String(row.overridden_at) : null,
    createdAt: String(row.created_at),
  };
}
