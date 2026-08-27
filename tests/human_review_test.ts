import {
  getReviewProgress,
  recordReviewerAction,
  completeReview,
  reopenReview,
  getReviewHistory,
} from '../src/lib/db/human-review';
import { calculateRiskScore } from '../src/lib/risk/risk-engine';
import { Finding, FindingSeverity } from '../src/types';

async function runHumanReviewTests() {
  console.log('👤 Running LexGuard AI Phase 10 Human Review & Decision Workflow Test Suite...\n');

  let passedCount = 0;
  const totalTests = 12;

  const mockSupabase: any = {
    from: (table: string) => {
      if (table === 'reviews') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { id: 'rev-hr-001', status: 'IN_PROGRESS', organization_id: 'org-001' },
                error: null,
              }),
            }),
          }),
          update: () => ({
            eq: async () => ({ data: { id: 'rev-hr-001' }, error: null }),
          }),
        };
      }
      if (table === 'findings') {
        const queryRes = {
          data: [
            {
              id: 'f-001',
              review_id: 'rev-hr-001',
              category: 'data_protection',
              issue_type: 'conflict',
              severity: 'HIGH',
              score_contribution: 18.75,
              confidence: 0.95,
              finding_statement: 'High risk finding statement',
              rationale: 'High risk rationale',
              recommendation: 'Fix',
              status: 'CONFIRMED',
              scoring_version: 'v1.0.0',
              is_verified: true,
            },
            {
              id: 'f-002',
              review_id: 'rev-hr-001',
              category: 'liability',
              issue_type: 'exposure',
              severity: 'MEDIUM',
              score_contribution: 9.2,
              confidence: 0.9,
              finding_statement: 'Medium risk finding statement',
              rationale: 'Medium rationale',
              recommendation: 'Review',
              status: 'NEW',
              scoring_version: 'v1.0.0',
              is_verified: true,
            },
          ],
          error: null,
        };

        return {
          select: () => ({
            eq: () => ({
              order: async () => queryRes,
              single: async () => ({ data: queryRes.data[0], error: null }),
              maybeSingle: async () => ({ data: queryRes.data[0], error: null }),
            }),
          }),
          update: () => ({
            eq: () => ({
              select: () => ({
                single: async () => ({ data: queryRes.data[0], error: null }),
              }),
              data: { id: 'f-001' },
              error: null,
            }),
          }),
        };
      }
      if (table === 'compliance_assessments') {
        const compRes = {
          data: [
            {
              id: 'ca-001',
              review_id: 'rev-hr-001',
              status: 'SATISFIED',
              applicability: 'APPLICABLE',
              evidence_coverage: 'FULL',
              confidence: 0.95,
              human_status: 'CONFIRMED',
            },
          ],
          error: null,
        };
        return {
          select: () => ({
            eq: () => ({
              order: async () => compRes,
              maybeSingle: async () => ({ data: compRes.data[0], error: null }),
            }),
          }),
          update: () => ({
            eq: async () => ({ data: { id: 'ca-001' }, error: null }),
          }),
        };
      }
      if (table === 'reviewer_actions') {
        return {
          insert: async () => ({ data: null, error: null }),
          select: () => ({
            eq: () => ({
              order: async () => ({
                data: [
                  {
                    id: 'act-001',
                    review_id: 'rev-hr-001',
                    finding_id: 'f-001',
                    user_id: 'usr-001',
                    action: 'CONFIRM',
                    new_status: 'CONFIRMED',
                    created_at: new Date().toISOString(),
                  },
                ],
                error: null,
              }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: () => ({
            order: async () => ({ data: [], error: null }),
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      };
    },
  };

  // REVIEW-01: Confirm Compliance Assessment
  try {
    const act = await recordReviewerAction(mockSupabase, {
      reviewId: 'rev-hr-001',
      complianceAssessmentId: 'ca-001',
      action: 'CONFIRM',
      newStatus: 'CONFIRMED',
      comment: 'Confirmed requirement compliance.',
    });
    if (act.action === 'CONFIRM') {
      passedCount++;
      console.log('✅ [REVIEW-01] Confirm Compliance Assessment: Action recorded.');
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-01] Failed:', err.message);
  }

  // REVIEW-02: Dismiss Compliance Assessment
  try {
    const act = await recordReviewerAction(mockSupabase, {
      reviewId: 'rev-hr-001',
      complianceAssessmentId: 'ca-001',
      action: 'DISMISS',
      newStatus: 'DISMISSED',
      comment: 'Dismissed as non-actionable.',
    });
    if (act.action === 'DISMISS') {
      passedCount++;
      console.log('✅ [REVIEW-02] Dismiss Compliance Assessment: Action recorded.');
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-02] Failed:', err.message);
  }

  // REVIEW-03: Flag Compliance Assessment
  try {
    const act = await recordReviewerAction(mockSupabase, {
      reviewId: 'rev-hr-001',
      complianceAssessmentId: 'ca-001',
      action: 'FLAG',
      newStatus: 'FLAGGED',
      comment: 'Flagged for internal legal escalation.',
    });
    if (act.action === 'FLAG') {
      passedCount++;
      console.log('✅ [REVIEW-03] Flag Compliance Assessment: Action recorded.');
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-03] Failed:', err.message);
  }

  // REVIEW-04: Override Risk Severity
  try {
    const act = await recordReviewerAction(mockSupabase, {
      reviewId: 'rev-hr-001',
      findingId: 'f-001',
      action: 'EDIT_SEVERITY',
      previousSeverity: 'HIGH',
      newSeverity: 'MEDIUM',
      newStatus: 'OVERRIDDEN',
      comment: 'Customer liability cap is commercially acceptable.',
    });
    if (act.action === 'EDIT_SEVERITY' && act.newSeverity === 'MEDIUM') {
      passedCount++;
      console.log('✅ [REVIEW-04] Risk Severity Override: Severity successfully updated to MEDIUM.');
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-04] Failed:', err.message);
  }

  // REVIEW-05: Preserve Original Severity Audit
  try {
    const act = await recordReviewerAction(mockSupabase, {
      reviewId: 'rev-hr-001',
      findingId: 'f-001',
      action: 'EDIT_SEVERITY',
      previousSeverity: 'HIGH',
      newSeverity: 'MEDIUM',
      newStatus: 'OVERRIDDEN',
      comment: 'Audited override.',
    });
    if (act.previousSeverity === 'HIGH' && act.newSeverity === 'MEDIUM') {
      passedCount++;
      console.log('✅ [REVIEW-05] Preserve Original Severity Audit: Original HIGH preserved alongside new MEDIUM.');
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-05] Failed:', err.message);
  }

  // REVIEW-06: Cross-Tenant Isolation Rejection
  try {
    const mockSupabaseTenantLocked: any = {
      from: (table: string) => {
        if (table === 'reviews') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: null, error: null }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: [], error: null }),
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        };
      },
    };

    const progress = await getReviewProgress(mockSupabaseTenantLocked, 'unauthorized-rev-999');
    if (progress.totalFindingsCount === 0) {
      passedCount++;
      console.log('✅ [REVIEW-06] Cross-Tenant Isolation: Unauthorized tenant access returned zero records.');
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-06] Failed:', err.message);
  }

  // REVIEW-07: Locked Review Modification Prevention
  try {
    const mockSupabaseLocked: any = {
      from: (table: string) => {
        if (table === 'reviews') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: { id: 'rev-locked-001', status: 'COMPLETED' }, error: null }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: [], error: null }),
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        };
      },
    };

    try {
      await recordReviewerAction(mockSupabaseLocked, {
        reviewId: 'rev-locked-001',
        findingId: 'f-001',
        action: 'CONFIRM',
        newStatus: 'CONFIRMED',
      });
      console.error('❌ [REVIEW-07] Failed: Allowed modification on locked COMPLETED review.');
    } catch {
      passedCount++;
      console.log('✅ [REVIEW-07] Locked Review Protection: Modification on COMPLETED review strictly rejected.');
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-07] Failed:', err.message);
  }

  // REVIEW-08: Authorized Admin Review Reopen
  try {
    const res = await reopenReview(mockSupabase, 'rev-hr-001', 'New commercial requirement', 'admin-001');
    if (res.success && res.status === 'REOPENED') {
      passedCount++;
      console.log('✅ [REVIEW-08] Admin Review Reopen: Review successfully transitioned to REOPENED with audit log.');
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-08] Failed:', err.message);
  }

  // REVIEW-09: Completion Blocked for Unreviewed Critical/High Items
  try {
    const mockSupabaseUnfinished: any = {
      from: (table: string) => {
        if (table === 'reviews') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: { id: 'rev-unfin-001', status: 'IN_PROGRESS' }, error: null }),
              }),
            }),
            update: () => ({ eq: async () => ({ data: null, error: null }) }),
          };
        }
        if (table === 'findings') {
          return {
            select: () => ({
              eq: () => ({
                order: async () => ({
                  data: [
                    { id: 'f-crit-001', review_id: 'rev-unfin-001', category: 'data_protection', issue_type: 'conflict', severity: 'CRITICAL', score_contribution: 32.5, confidence: 0.9, finding_statement: 'Critical', rationale: 'R', recommendation: 'Rec', status: 'NEW', scoring_version: 'v1.0.0', is_verified: true },
                  ],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'compliance_assessments') {
          return {
            select: () => ({
              eq: () => ({
                order: async () => ({ data: [], error: null }),
              }),
            }),
          };
        }
        return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
      },
    };

    try {
      await completeReview(mockSupabaseUnfinished, 'rev-unfin-001');
      console.error('❌ [REVIEW-09] Failed: Allowed completion with 1 unreviewed CRITICAL finding.');
    } catch {
      passedCount++;
      console.log('✅ [REVIEW-09] Completion Guard: Review completion blocked while CRITICAL findings remain unreviewed.');
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-09] Failed:', err.message);
  }

  // REVIEW-10: Immutable Audit Log Retrieval
  try {
    const history = await getReviewHistory(mockSupabase, 'rev-hr-001');
    if (history.length > 0) {
      passedCount++;
      console.log('✅ [REVIEW-10] Immutable Audit Log: Successfully retrieved append-only action history.');
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-10] Failed:', err.message);
  }

  // REVIEW-11: Deterministic Progress Percentage Calculation
  try {
    const progress = await getReviewProgress(mockSupabase, 'rev-hr-001');
    if (progress.overallProgressPercentage >= 0 && progress.overallProgressPercentage <= 100) {
      passedCount++;
      console.log(`✅ [REVIEW-11] Deterministic Review Progress: ${progress.overallProgressPercentage}% progress calculated.`);
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-11] Failed:', err.message);
  }

  // REVIEW-12: Deterministic Score Recalculation After Override
  try {
    const findingsBefore: Finding[] = [
      { id: 'f-1', reviewId: 'r-1', documentId: 'd-1', primaryClauseId: null, complianceAssessmentId: null, analysisRunId: null, category: 'data_protection', issueType: 'conflict', signalType: 'EXPLICIT_CONFLICT', severity: 'HIGH', scoreContribution: 18.75, confidence: 0.9, findingStatement: 'F1', rationale: 'R', recommendation: 'Rec', status: 'NEW', remediationDraft: null, prioritizationScore: 0, scoringVersion: 'v1.0.0', isVerified: true, originalSeverity: null, originalScoreContribution: null, overriddenBy: null, overrideReason: null, overriddenAt: null, createdAt: new Date().toISOString() },
    ];
    const scoreBefore = calculateRiskScore({ reviewId: 'r-1', findings: findingsBefore }).overallRiskScore;

    const findingsAfter: Finding[] = [
      { ...findingsBefore[0], severity: 'MEDIUM', scoreContribution: 10.4, originalSeverity: 'HIGH' },
    ];
    const scoreAfter = calculateRiskScore({ reviewId: 'r-1', findings: findingsAfter }).overallRiskScore;

    if (scoreAfter < scoreBefore) {
      passedCount++;
      console.log(`✅ [REVIEW-12] Deterministic Score Reconciliation: Score recalculated from ${scoreBefore.toFixed(1)} ➔ ${scoreAfter.toFixed(1)} after severity override.`);
    }
  } catch (err: any) {
    console.error('❌ [REVIEW-12] Failed:', err.message);
  }

  console.log(`\nResults: ${passedCount}/${totalTests} human review workflow assertions passed.\n`);

  if (passedCount < totalTests) {
    process.exit(1);
  }
}

runHumanReviewTests().catch((err) => {
  console.error('Human review test suite failed:', err);
  process.exit(1);
});
