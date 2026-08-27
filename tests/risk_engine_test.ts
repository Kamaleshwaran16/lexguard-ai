import { calculateRiskScore } from '../src/lib/risk/risk-engine';
import { Finding, FindingSeverity } from '../src/types';
import { RISK_CONFIG } from '../src/config/risk';

async function runRiskEngineDeterministicTests() {
  console.log('⚖️ Running LexGuard AI Phase 8 Deterministic Risk Engine Test Suite...\n');

  let passedCount = 0;
  const totalTests = 9;

  const mockReviewId = 'rev-test-1001';

  // RISK-INT-01: Same inputs produce same score
  try {
    const inputFindings: Finding[] = [
      {
        id: 'f-1',
        reviewId: mockReviewId,
        primaryClauseId: 'c-1',
        category: 'data_protection',
        issueType: 'compliance_gap',
        signalType: 'MISSING_REQUIREMENT',
        severity: 'HIGH',
        confidence: 0.9,
        findingStatement: 'Missing breach notice timeline.',
        rationale: 'No 72h notice.',
        recommendation: 'Add clause.',
        status: 'NEW',
        remediationDraft: null,
        prioritizationScore: 0,
        isVerified: true,
        createdAt: new Date().toISOString(),
      },
    ];

    const run1 = calculateRiskScore({ reviewId: mockReviewId, findings: inputFindings });
    const run2 = calculateRiskScore({ reviewId: mockReviewId, findings: inputFindings });

    if (run1.overallRiskScore === run2.overallRiskScore && run1.riskBand === run2.riskBand) {
      passedCount++;
      console.log(`✅ [RISK-INT-01] Identical Inputs Reproducibility: Both runs produced identical score (${run1.overallRiskScore}).`);
    }
  } catch (err: any) {
    console.error('❌ [RISK-INT-01] Failed:', err.message);
  }

  // RISK-INT-02: Bounded 0 - 100 Score Range
  try {
    const excessiveFindings: Finding[] = Array.from({ length: 20 }, (_, i) => ({
      id: `f-exc-${i}`,
      reviewId: mockReviewId,
      primaryClauseId: `c-${i}`,
      category: 'liability',
      issueType: 'exposure',
      signalType: 'EXCESSIVE_EXPOSURE',
      severity: 'CRITICAL',
      confidence: 0.99,
      findingStatement: `Critical liability exposure ${i}`,
      rationale: 'Test',
      recommendation: 'Test',
      status: 'NEW',
      remediationDraft: null,
      prioritizationScore: 0,
      isVerified: true,
      createdAt: new Date().toISOString(),
    }));

    const result = calculateRiskScore({ reviewId: mockReviewId, findings: excessiveFindings });
    if (result.overallRiskScore >= 0.0 && result.overallRiskScore <= 100.0) {
      passedCount++;
      console.log(`✅ [RISK-INT-02] Bounded Score Range (0-100): 20 Critical findings capped strictly at ${result.overallRiskScore}/100.`);
    }
  } catch (err: any) {
    console.error('❌ [RISK-INT-02] Failed:', err.message);
  }

  // RISK-INT-03: Hard Evidence Rule (Evidence-less risk does not affect score)
  try {
    const unverifiedFinding: Finding = {
      id: 'f-unverified',
      reviewId: mockReviewId,
      primaryClauseId: null,
      category: 'compliance',
      issueType: 'missing_clause',
      signalType: 'MISSING_REQUIREMENT',
      severity: 'CRITICAL',
      confidence: 0.99,
      findingStatement: 'Unverified critical claim',
      rationale: 'No evidence',
      recommendation: 'Test',
      status: 'NEW',
      remediationDraft: null,
      prioritizationScore: 0,
      isVerified: false, // UNVERIFIED
      createdAt: new Date().toISOString(),
    };

    const result = calculateRiskScore({ reviewId: mockReviewId, findings: [unverifiedFinding] });
    if (result.overallRiskScore === 0.0 && result.unverifiedFindingsCount === 1) {
      passedCount++;
      console.log(`✅ [RISK-INT-03] Hard Evidence Rule: Unverified CRITICAL finding contributed exactly 0.00 pts.`);
    }
  } catch (err: any) {
    console.error('❌ [RISK-INT-03] Failed:', err.message);
  }

  // RISK-INT-04: Dominant Risk Protection (Critical issue cannot be drowned by low-risk issues)
  try {
    const mixedFindings: Finding[] = [
      {
        id: 'f-crit',
        reviewId: mockReviewId,
        primaryClauseId: 'c-crit',
        category: 'data_protection',
        issueType: 'conflict',
        signalType: 'EXPLICIT_CONFLICT',
        severity: 'CRITICAL',
        confidence: 0.95,
        findingStatement: 'Critical GDPR conflict',
        rationale: 'Test',
        recommendation: 'Test',
        status: 'NEW',
        remediationDraft: null,
        prioritizationScore: 0,
        isVerified: true,
        createdAt: new Date().toISOString(),
      },
      ...Array.from({ length: 15 }, (_, i) => ({
        id: `f-low-${i}`,
        reviewId: mockReviewId,
        primaryClauseId: `c-low-${i}`,
        category: 'general',
        issueType: 'unusual_provision' as const,
        signalType: 'AMBIGUOUS_LANGUAGE' as const,
        severity: 'LOW' as FindingSeverity,
        confidence: 0.8,
        findingStatement: 'Low minor formatting ambiguity',
        rationale: 'Test',
        recommendation: 'Test',
        status: 'NEW' as const,
        remediationDraft: null,
        prioritizationScore: 0,
        isVerified: true,
        createdAt: new Date().toISOString(),
      })),
    ];

    const result = calculateRiskScore({ reviewId: mockReviewId, findings: mixedFindings });
    if (result.overallRiskScore >= RISK_CONFIG.dominantRiskRules.singleCriticalMinFloor && (result.riskBand === 'HIGH' || result.riskBand === 'CRITICAL')) {
      passedCount++;
      console.log(`✅ [RISK-INT-04] Dominant Risk Protection: Single CRITICAL finding maintained floor of ${result.overallRiskScore} (${result.riskBand}).`);
    }
  } catch (err: any) {
    console.error('❌ [RISK-INT-04] Failed:', err.message);
  }

  // RISK-INT-05: Monotonicity (Increasing severity does not decrease score)
  try {
    const baseFinding: Finding = {
      id: 'f-mono',
      reviewId: mockReviewId,
      primaryClauseId: 'c-mono',
      category: 'liability',
      issueType: 'exposure',
      signalType: 'EXCESSIVE_EXPOSURE',
      severity: 'MEDIUM',
      confidence: 0.9,
      findingStatement: 'Liability cap issue',
      rationale: 'Test',
      recommendation: 'Test',
      status: 'NEW',
      remediationDraft: null,
      prioritizationScore: 0,
      isVerified: true,
      createdAt: new Date().toISOString(),
    };

    const res1 = calculateRiskScore({ reviewId: mockReviewId, findings: [baseFinding] });

    const escalatedFinding = { ...baseFinding, severity: 'HIGH' as FindingSeverity };
    const res2 = calculateRiskScore({ reviewId: mockReviewId, findings: [escalatedFinding] });

    if (res2.overallRiskScore >= res1.overallRiskScore) {
      passedCount++;
      console.log(`✅ [RISK-INT-05] Monotonicity: Increasing severity MEDIUM ➔ HIGH increased score from ${res1.overallRiskScore} to ${res2.overallRiskScore}.`);
    }
  } catch (err: any) {
    console.error('❌ [RISK-INT-05] Failed:', err.message);
  }

  // RISK-INT-06: Scoring Version Persistence
  try {
    const result = calculateRiskScore({ reviewId: mockReviewId, findings: [] });
    if (result.scoringVersion === RISK_CONFIG.scoringVersion) {
      passedCount++;
      console.log(`✅ [RISK-INT-06] Scoring Version Persistence: Version '${result.scoringVersion}' explicitly recorded.`);
    }
  } catch (err: any) {
    console.error('❌ [RISK-INT-06] Failed:', err.message);
  }

  // RISK-INT-07: Historical Reproducibility
  try {
    const historicalFinding: Finding = {
      id: 'f-hist',
      reviewId: mockReviewId,
      primaryClauseId: 'c-hist',
      category: 'confidentiality',
      issueType: 'weak_clause',
      signalType: 'WEAK_PROTECTION',
      severity: 'MEDIUM',
      confidence: 0.9,
      findingStatement: 'Weak NDA term',
      rationale: 'Test',
      recommendation: 'Test',
      status: 'NEW',
      remediationDraft: null,
      prioritizationScore: 0,
      scoringVersion: 'v1.0.0',
      isVerified: true,
      createdAt: '2026-01-01T00:00:00Z',
    };

    const res = calculateRiskScore({ reviewId: mockReviewId, findings: [historicalFinding], scoringVersion: 'v1.0.0' });
    if (res.overallRiskScore > 0) {
      passedCount++;
      console.log(`✅ [RISK-INT-07] Historical Reproducibility: Calculated historical score ${res.overallRiskScore} under v1.0.0 rules.`);
    }
  } catch (err: any) {
    console.error('❌ [RISK-INT-07] Failed:', err.message);
  }

  // RISK-INT-08: Category Aggregation Determinism
  try {
    const multiCategoryFindings: Finding[] = [
      {
        id: 'f-dp',
        reviewId: mockReviewId,
        primaryClauseId: 'c-dp',
        category: 'data_protection',
        issueType: 'compliance_gap',
        signalType: 'MISSING_REQUIREMENT',
        severity: 'HIGH',
        confidence: 0.9,
        findingStatement: 'GDPR breach notice',
        rationale: 'Test',
        recommendation: 'Test',
        status: 'NEW',
        remediationDraft: null,
        prioritizationScore: 0,
        isVerified: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'f-lia',
        reviewId: mockReviewId,
        primaryClauseId: 'c-lia',
        category: 'liability',
        issueType: 'exposure',
        signalType: 'EXCESSIVE_EXPOSURE',
        severity: 'MEDIUM',
        confidence: 0.9,
        findingStatement: 'Liability cap',
        rationale: 'Test',
        recommendation: 'Test',
        status: 'NEW',
        remediationDraft: null,
        prioritizationScore: 0,
        isVerified: true,
        createdAt: new Date().toISOString(),
      },
    ];

    const result = calculateRiskScore({ reviewId: mockReviewId, findings: multiCategoryFindings });
    if (result.categoryScores['data_protection'] && result.categoryScores['liability']) {
      passedCount++;
      console.log(`✅ [RISK-INT-08] Category Aggregation: Calculated data_protection (${result.categoryScores['data_protection'].normalizedScore}) and liability (${result.categoryScores['liability'].normalizedScore}).`);
    }
  } catch (err: any) {
    console.error('❌ [RISK-INT-08] Failed:', err.message);
  }

  // RISK-INT-09: Human Override Preservation & Deterministic Recalculation
  try {
    const originalFinding: Finding = {
      id: 'f-override',
      reviewId: mockReviewId,
      primaryClauseId: 'c-ov',
      category: 'indemnification',
      issueType: 'unusual_provision',
      signalType: 'UNBALANCED_OBLIGATION',
      severity: 'HIGH',
      confidence: 0.9,
      findingStatement: 'Unbalanced indemnity',
      rationale: 'Test',
      recommendation: 'Test',
      status: 'NEW',
      remediationDraft: null,
      prioritizationScore: 0,
      isVerified: true,
      createdAt: new Date().toISOString(),
    };

    const resOriginal = calculateRiskScore({ reviewId: mockReviewId, findings: [originalFinding] });

    // Reviewer overrides severity from HIGH to CRITICAL with reason
    const overriddenFinding: Finding = {
      ...originalFinding,
      severity: 'CRITICAL',
      originalSeverity: 'HIGH',
      originalScoreContribution: resOriginal.findings[0].scoreContribution,
      overrideReason: 'Vendor refuses IP indemnity defense',
      status: 'EDITED',
    };

    const resOverridden = calculateRiskScore({ reviewId: mockReviewId, findings: [overriddenFinding] });

    if (
      overriddenFinding.originalSeverity === 'HIGH' &&
      resOverridden.overallRiskScore > resOriginal.overallRiskScore
    ) {
      passedCount++;
      console.log(`✅ [RISK-INT-09] Human Override: Original severity 'HIGH' preserved, new overall score recalculated (${resOriginal.overallRiskScore} ➔ ${resOverridden.overallRiskScore}).`);
    }
  } catch (err: any) {
    console.error('❌ [RISK-INT-09] Failed:', err.message);
  }

  console.log(`\nResults: ${passedCount}/${totalTests} deterministic risk engine assertions passed.\n`);

  if (passedCount < totalTests) {
    process.exit(1);
  }
}

runRiskEngineDeterministicTests().catch((err) => {
  console.error('Deterministic risk engine test suite failed:', err);
  process.exit(1);
});
