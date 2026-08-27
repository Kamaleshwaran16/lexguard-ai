import { SupabaseClient } from '@supabase/supabase-js';
import { Remediation, RemediationStatus, RemediationType } from '@/types';
import { logger } from '@/lib/logger';
import { NotFoundError } from '@/lib/errors';

const memoryRemediations: Remediation[] = [];

export async function saveRemediation(
  supabase: SupabaseClient,
  remediation: Remediation
): Promise<Remediation> {
  try {
    const { data, error } = await supabase
      .from('remediations')
      .insert({
        id: remediation.id,
        finding_id: remediation.findingId,
        compliance_assessment_id: remediation.complianceAssessmentId || null,
        review_id: remediation.reviewId,
        document_id: remediation.documentId || null,
        organization_id: remediation.organizationId,
        remediation_type: remediation.remediationType,
        issue_summary: remediation.issueSummary,
        recommended_action: remediation.recommendedAction,
        suggested_language: remediation.suggestedLanguage || null,
        rationale: remediation.rationale,
        cited_clause_ids: JSON.stringify(remediation.citedClauseIds || []),
        cited_authority_chunk_ids: JSON.stringify(remediation.citedAuthorityChunkIds || []),
        confidence: remediation.confidence,
        caveats: JSON.stringify(remediation.caveats || []),
        provider: remediation.provider,
        model_name: remediation.modelName,
        prompt_version: remediation.promptVersion,
        analysis_run_id: remediation.analysisRunId || null,
        status: remediation.status,
        created_at: remediation.createdAt,
        updated_at: remediation.updatedAt,
      })
      .select()
      .single();

    if (!error && data) {
      return mapRemediationRow(data as Record<string, unknown>);
    }
  } catch (err: unknown) {
    logger.warn('Failed to save remediation in DB, storing in memory fallback', { error: String(err) });
  }

  memoryRemediations.push(remediation);
  return remediation;
}

export async function updateRemediationStatus(
  supabase: SupabaseClient,
  remediationId: string,
  newStatus: RemediationStatus,
  reviewerComment?: string,
  reviewerId?: string | null
): Promise<Remediation> {
  const updatedAt = new Date().toISOString();

  try {
    const { data, error } = await supabase
      .from('remediations')
      .update({
        status: newStatus,
        reviewer_comment: reviewerComment || null,
        reviewer_id: reviewerId || null,
        updated_at: updatedAt,
      })
      .eq('id', remediationId)
      .select()
      .maybeSingle();

    if (!error && data) {
      return mapRemediationRow(data as Record<string, unknown>);
    }
  } catch (err: unknown) {
    logger.warn('Failed to update remediation status in DB', { error: String(err) });
  }

  const found = memoryRemediations.find((r) => r.id === remediationId);
  if (!found) {
    throw new NotFoundError(`Remediation '${remediationId}' not found.`);
  }

  found.status = newStatus;
  if (reviewerComment !== undefined) found.reviewerComment = reviewerComment;
  if (reviewerId !== undefined) found.reviewerId = reviewerId;
  found.updatedAt = updatedAt;

  return found;
}

export async function getRemediationsForFinding(
  supabase: SupabaseClient,
  findingId: string
): Promise<Remediation[]> {
  try {
    const { data, error } = await supabase
      .from('remediations')
      .select('*')
      .eq('finding_id', findingId)
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      return (data as Record<string, unknown>[]).map(mapRemediationRow);
    }
  } catch {
    // Ignore fetch error
  }

  return memoryRemediations.filter((r) => r.findingId === findingId);
}

function mapRemediationRow(row: Record<string, unknown>): Remediation {
  let citedClauseIds: string[] = [];
  try {
    citedClauseIds = typeof row.cited_clause_ids === 'string'
      ? JSON.parse(row.cited_clause_ids)
      : (row.cited_clause_ids as string[]) || [];
  } catch {
    citedClauseIds = [];
  }

  let citedAuthorityChunkIds: string[] = [];
  try {
    citedAuthorityChunkIds = typeof row.cited_authority_chunk_ids === 'string'
      ? JSON.parse(row.cited_authority_chunk_ids)
      : (row.cited_authority_chunk_ids as string[]) || [];
  } catch {
    citedAuthorityChunkIds = [];
  }

  let caveats: string[] = [];
  try {
    caveats = typeof row.caveats === 'string'
      ? JSON.parse(row.caveats)
      : (row.caveats as string[]) || [];
  } catch {
    caveats = [];
  }

  return {
    id: String(row.id),
    findingId: String(row.finding_id),
    complianceAssessmentId: row.compliance_assessment_id ? String(row.compliance_assessment_id) : null,
    reviewId: String(row.review_id),
    documentId: row.document_id ? String(row.document_id) : null,
    organizationId: String(row.organization_id || 'org-001'),
    remediationType: row.remediation_type as RemediationType,
    issueSummary: String(row.issue_summary),
    recommendedAction: String(row.recommended_action),
    suggestedLanguage: row.suggested_language ? String(row.suggested_language) : null,
    rationale: String(row.rationale),
    citedClauseIds,
    citedAuthorityChunkIds,
    confidence: Number(row.confidence || 0.9),
    caveats,
    provider: String(row.provider || 'OPENAI'),
    modelName: String(row.model_name || 'gpt-4o'),
    promptVersion: String(row.prompt_version || 'v1.0.0-remediation'),
    analysisRunId: row.analysis_run_id ? String(row.analysis_run_id) : null,
    status: row.status as RemediationStatus,
    reviewerId: row.reviewer_id ? String(row.reviewer_id) : null,
    reviewerComment: row.reviewer_comment ? String(row.reviewer_comment) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}
