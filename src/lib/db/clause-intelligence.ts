import { SupabaseClient } from '@supabase/supabase-js';
import { ClauseIntelligence, ClauseCategory, ClauseType, ClauseAttributes } from '@/types';
import { logger } from '@/lib/logger';
import { AuthorizationError } from '@/lib/errors';

export interface CreateClauseIntelligenceParams {
  clauseId: string;
  analysisRunId: string | null;
  promptVersionId: string | null;
  category: ClauseCategory;
  clauseType: ClauseType;
  confidence: number;
  attributes: ClauseAttributes;
  processingStatus?: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  errorMessage?: string | null;
  provider: string;
  modelName: string;
}

/**
 * Creates or upserts a Clause Intelligence record for a given clause and analysis run.
 */
export async function upsertClauseIntelligenceRecord(
  supabase: SupabaseClient,
  params: CreateClauseIntelligenceParams
): Promise<ClauseIntelligence> {
  const payload = {
    clause_id: params.clauseId,
    analysis_run_id: params.analysisRunId,
    prompt_version_id: params.promptVersionId,
    category: params.category,
    clause_type: params.clauseType,
    confidence: params.confidence,
    attributes: params.attributes,
    processing_status: params.processingStatus || 'COMPLETED',
    error_message: params.errorMessage || null,
    provider: params.provider,
    model_name: params.modelName,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('clause_intelligence')
    .upsert(payload, { onConflict: 'clause_id,analysis_run_id' })
    .select()
    .single();

  if (error || !data) {
    logger.error('Failed to upsert clause intelligence record', error, { clauseId: params.clauseId });
    throw new AuthorizationError('Failed to persist clause AI classification.');
  }

  // Also update primary legacy columns on public.clauses for convenience queries
  await supabase
    .from('clauses')
    .update({
      classified_category: params.category,
      classification_confidence: params.confidence,
    })
    .eq('id', params.clauseId);

  return mapClauseIntelligenceRow(data);
}

/**
 * Fetches the latest Clause Intelligence record for a given clause ID.
 */
export async function getClauseIntelligenceByClauseId(
  supabase: SupabaseClient,
  clauseId: string
): Promise<ClauseIntelligence | null> {
  const { data, error } = await supabase
    .from('clause_intelligence')
    .select('*')
    .eq('clause_id', clauseId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    logger.error('Failed to fetch clause intelligence by clauseId', error, { clauseId });
    return null;
  }

  if (!data) return null;
  return mapClauseIntelligenceRow(data);
}

/**
 * Lists all Clause Intelligence records for a given analysis run.
 */
export async function listClauseIntelligenceForRun(
  supabase: SupabaseClient,
  analysisRunId: string
): Promise<ClauseIntelligence[]> {
  const { data, error } = await supabase
    .from('clause_intelligence')
    .select('*')
    .eq('analysis_run_id', analysisRunId)
    .order('created_at', { ascending: true });

  if (error) {
    logger.error('Failed to list clause intelligence for run', error, { analysisRunId });
    return [];
  }

  return (data || []).map(mapClauseIntelligenceRow);
}

/**
 * Lists all Clause Intelligence records for a review.
 */
export async function listClauseIntelligenceForReview(
  supabase: SupabaseClient,
  reviewId: string
): Promise<ClauseIntelligence[]> {
  try {
    const { data, error } = await supabase
      .from('clause_intelligence')
      .select(`
        *,
        clauses!inner (
          document_id,
          documents!inner (
            review_id
          )
        )
      `)
      .eq('clauses.documents.review_id', reviewId);

    if (!error && data && data.length > 0) {
      return data.map(mapClauseIntelligenceRow);
    }
  } catch (err: unknown) {
    logger.warn('Failed to fetch clause intelligence for review from DB', { error: String(err) });
  }

  return [];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapClauseIntelligenceRow(row: any): ClauseIntelligence {
  return {
    id: row.id,
    clauseId: row.clause_id,
    analysisRunId: row.analysis_run_id,
    promptVersionId: row.prompt_version_id,
    category: row.category as ClauseCategory,
    clauseType: row.clause_type as ClauseType,
    confidence: Number(row.confidence),
    attributes: row.attributes as ClauseAttributes,
    processingStatus: row.processing_status,
    errorMessage: row.error_message,
    provider: row.provider,
    modelName: row.model_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
