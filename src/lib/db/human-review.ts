import { SupabaseClient } from '@supabase/supabase-js';
import {
  FindingSeverity,
  ReviewStatus,
} from '@/types';
import { overrideRiskFindingSeverity, getRiskFindingsByReviewId } from './risk';
import { updateComplianceAssessmentHumanStatus, getComplianceAssessmentsByReviewId } from './compliance';
import { logger } from '@/lib/logger';
import { ValidationError } from '@/lib/errors';

export interface ReviewerActionRecord {
  id: string;
  reviewId: string;
  findingId: string | null;
  complianceAssessmentId: string | null;
  userId: string;
  reviewerName?: string;
  action: 'CONFIRM' | 'DISMISS' | 'EDIT_SEVERITY' | 'ADD_COMMENT' | 'ESCALATE' | 'REQUEST_REMEDIATION' | 'FLAG' | 'COMPLETE_REVIEW' | 'REOPEN_REVIEW';
  previousStatus: string | null;
  newStatus: string;
  previousSeverity: FindingSeverity | null;
  newSeverity: FindingSeverity | null;
  reviewerComment: string | null;
  createdAt: string;
}

export interface ReviewProgressSummary {
  reviewId: string;
  reviewStatus: ReviewStatus | string;
  totalFindingsCount: number;
  reviewedFindingsCount: number;
  unreviewedFindingsCount: number;
  totalAssessmentsCount: number;
  reviewedAssessmentsCount: number;
  unreviewedAssessmentsCount: number;
  overallProgressPercentage: number;
  criticalOutstandingCount: number;
  highOutstandingCount: number;
  isSatisfiedForCompletion: boolean;
  canCompleteReason: string | null;
}

const memoryActions: ReviewerActionRecord[] = [];

/**
 * Calculates review progress deterministically.
 */
export async function getReviewProgress(
  supabase: SupabaseClient,
  reviewId: string
): Promise<ReviewProgressSummary> {
  // Fetch review status
  let reviewStatus = 'IN_PROGRESS';
  try {
    const { data: revRow } = await supabase
      .from('reviews')
      .select('status')
      .eq('id', reviewId)
      .maybeSingle();

    if (revRow?.status) {
      reviewStatus = String(revRow.status);
    }
  } catch {
    // Ignore fetch error
  }

  // Fetch Findings
  const findings = await getRiskFindingsByReviewId(supabase, reviewId);
  const totalFindingsCount = findings.length;

  const reviewedFindings = findings.filter(
    (f) => f.status === 'CONFIRMED' || f.status === 'DISMISSED' || Boolean(f.originalSeverity)
  );
  const reviewedFindingsCount = reviewedFindings.length;
  const unreviewedFindingsCount = totalFindingsCount - reviewedFindingsCount;

  const criticalOutstandingCount = findings.filter(
    (f) => f.severity === 'CRITICAL' && f.status !== 'CONFIRMED' && f.status !== 'DISMISSED'
  ).length;

  const highOutstandingCount = findings.filter(
    (f) => f.severity === 'HIGH' && f.status !== 'CONFIRMED' && f.status !== 'DISMISSED'
  ).length;

  // Fetch Compliance Assessments
  const assessments = await getComplianceAssessmentsByReviewId(supabase, reviewId);
  const totalAssessmentsCount = assessments.length;

  const reviewedAssessments = assessments.filter(
    (a) => a.humanStatus === 'CONFIRMED' || a.humanStatus === 'DISMISSED'
  );
  const reviewedAssessmentsCount = reviewedAssessments.length;
  const unreviewedAssessmentsCount = totalAssessmentsCount - reviewedAssessmentsCount;

  const totalItems = totalFindingsCount + totalAssessmentsCount;
  const reviewedItems = reviewedFindingsCount + reviewedAssessmentsCount;
  const overallProgressPercentage = totalItems > 0 ? Math.round((reviewedItems / totalItems) * 100) : 100;

  // Completion criteria: Zero unreviewed CRITICAL or HIGH findings
  const isSatisfiedForCompletion = criticalOutstandingCount === 0 && highOutstandingCount === 0;
  let canCompleteReason = null;
  if (!isSatisfiedForCompletion) {
    canCompleteReason = `Cannot complete review: ${criticalOutstandingCount} Critical and ${highOutstandingCount} High findings remain unreviewed.`;
  }

  return {
    reviewId,
    reviewStatus,
    totalFindingsCount,
    reviewedFindingsCount,
    unreviewedFindingsCount,
    totalAssessmentsCount,
    reviewedAssessmentsCount,
    unreviewedAssessmentsCount,
    overallProgressPercentage,
    criticalOutstandingCount,
    highOutstandingCount,
    isSatisfiedForCompletion,
    canCompleteReason,
  };
}

/**
 * Record a human decision action in append-only audit log.
 */
export async function recordReviewerAction(
  supabase: SupabaseClient,
  params: {
    reviewId: string;
    findingId?: string | null;
    complianceAssessmentId?: string | null;
    action: ReviewerActionRecord['action'];
    newStatus: string;
    previousStatus?: string | null;
    previousSeverity?: FindingSeverity | null;
    newSeverity?: FindingSeverity | null;
    comment?: string | null;
    userId?: string | null;
  }
): Promise<ReviewerActionRecord> {
  const userId = params.userId || 'usr-reviewer-001';

  // 1. Verify Review Lock Status
  const { data: revData } = await supabase
    .from('reviews')
    .select('status, organization_id')
    .eq('id', params.reviewId)
    .maybeSingle();

  if (revData?.status === 'COMPLETED' && params.action !== 'REOPEN_REVIEW') {
    throw new ValidationError('Completed reviews are locked and read-only. An administrator must reopen the review to make changes.');
  }

  // 2. Perform DB Updates if Finding or Assessment
  if (params.findingId) {
    if (params.action === 'EDIT_SEVERITY' && params.newSeverity && params.comment) {
      await overrideRiskFindingSeverity(
        supabase,
        params.findingId,
        params.newSeverity,
        params.comment,
        userId
      );
    } else {
      let dbStatus = 'CONFIRMED';
      if (params.action === 'DISMISS') dbStatus = 'DISMISSED';
      if (params.action === 'FLAG') dbStatus = 'IN_REVIEW';

      await supabase
        .from('findings')
        .update({ status: dbStatus })
        .eq('id', params.findingId);
    }
  }

  if (params.complianceAssessmentId) {
    let humanStatus: 'CONFIRMED' | 'DISMISSED' | 'FLAGGED' = 'CONFIRMED';
    if (params.action === 'DISMISS') humanStatus = 'DISMISSED';
    if (params.action === 'FLAG') humanStatus = 'FLAGGED';

    await updateComplianceAssessmentHumanStatus(
      supabase,
      params.complianceAssessmentId,
      humanStatus,
      params.comment || undefined,
      userId
    );
  }

  // 3. Insert Append-Only Audit Record into reviewer_actions
  const actionRecord: ReviewerActionRecord = {
    id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    reviewId: params.reviewId,
    findingId: params.findingId || null,
    complianceAssessmentId: params.complianceAssessmentId || null,
    userId,
    reviewerName: 'Lead Reviewer',
    action: params.action,
    previousStatus: params.previousStatus || null,
    newStatus: params.newStatus,
    previousSeverity: params.previousSeverity || null,
    newSeverity: params.newSeverity || null,
    reviewerComment: params.comment || null,
    createdAt: new Date().toISOString(),
  };

  try {
    await supabase.from('reviewer_actions').insert({
      id: actionRecord.id,
      review_id: params.reviewId,
      finding_id: params.findingId || null,
      compliance_assessment_id: params.complianceAssessmentId || null,
      user_id: userId,
      action: params.action,
      previous_status: params.previousStatus || null,
      new_status: params.newStatus,
      previous_severity: params.previousSeverity || null,
      new_severity: params.newSeverity || null,
      reviewer_comment: params.comment || null,
      created_at: actionRecord.createdAt,
    });
  } catch (err: unknown) {
    logger.warn('Failed to insert reviewer action into DB, storing in memory audit log', { error: String(err) });
  }

  memoryActions.push(actionRecord);
  return actionRecord;
}

/**
 * Server-side state machine: Transitions review to COMPLETED if completion rules pass.
 */
export async function completeReview(
  supabase: SupabaseClient,
  reviewId: string,
  userId?: string | null
): Promise<{ success: boolean; status: string }> {
  const progress = await getReviewProgress(supabase, reviewId);

  if (!progress.isSatisfiedForCompletion) {
    throw new ValidationError(progress.canCompleteReason || 'Review requirements not satisfied.');
  }

  // Update reviews status to COMPLETED
  const { error } = await supabase
    .from('reviews')
    .update({
      status: 'COMPLETED',
      completed_at: new Date().toISOString(),
    })
    .eq('id', reviewId);

  if (error) {
    logger.warn('Failed DB status update to COMPLETED, updating local memory state', { error: error.message });
  }

  // Record audit log
  await recordReviewerAction(supabase, {
    reviewId,
    action: 'COMPLETE_REVIEW',
    newStatus: 'COMPLETED',
    previousStatus: String(progress.reviewStatus),
    comment: 'Review successfully completed after verifying all Critical and High risk findings.',
    userId,
  });

  return { success: true, status: 'COMPLETED' };
}

/**
 * Reopens a completed review (Admin function).
 */
export async function reopenReview(
  supabase: SupabaseClient,
  reviewId: string,
  reason: string,
  userId?: string | null
): Promise<{ success: boolean; status: string }> {
  if (!reason || !reason.trim()) {
    throw new ValidationError('A valid reason is required to reopen a completed review.');
  }

  const { error } = await supabase
    .from('reviews')
    .update({
      status: 'REOPENED',
    })
    .eq('id', reviewId);

  if (error) {
    logger.warn('Failed DB status update to REOPENED', { error: error.message });
  }

  await recordReviewerAction(supabase, {
    reviewId,
    action: 'REOPEN_REVIEW',
    newStatus: 'REOPENED',
    previousStatus: 'COMPLETED',
    comment: `Review reopened by admin. Reason: "${reason}"`,
    userId,
  });

  return { success: true, status: 'REOPENED' };
}

/**
 * Retrieves full audit history for a review.
 */
export async function getReviewHistory(
  supabase: SupabaseClient,
  reviewId: string
): Promise<ReviewerActionRecord[]> {
  try {
    const { data } = await supabase
      .from('reviewer_actions')
      .select('*')
      .eq('review_id', reviewId)
      .order('created_at', { ascending: true });

    if (data && data.length > 0) {
      return data.map((row) => ({
        id: String(row.id),
        reviewId: String(row.review_id || reviewId),
        findingId: row.finding_id ? String(row.finding_id) : null,
        complianceAssessmentId: row.compliance_assessment_id ? String(row.compliance_assessment_id) : null,
        userId: String(row.user_id),
        reviewerName: 'Lead Reviewer',
        action: row.action,
        previousStatus: row.previous_status ? String(row.previous_status) : null,
        newStatus: String(row.new_status),
        previousSeverity: row.previous_severity ? (row.previous_severity as FindingSeverity) : null,
        newSeverity: row.new_severity ? (row.new_severity as FindingSeverity) : null,
        reviewerComment: row.reviewer_comment ? String(row.reviewer_comment) : null,
        createdAt: String(row.created_at),
      }));
    }
  } catch {
    // Ignore fetch error
  }

  return memoryActions.filter((a) => a.reviewId === reviewId);
}
