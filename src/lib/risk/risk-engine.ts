import { Finding, RiskEngineCalculationResult, CategoryRiskScore } from '@/types';
import { RISK_CONFIG, getRiskBandForScore, RiskSignalType } from '@/config/risk';

export interface DeterministicRiskEngineInput {
  reviewId: string;
  findings: Finding[];
  scoringVersion?: string;
}

export function calculateRiskScore(input: DeterministicRiskEngineInput): RiskEngineCalculationResult {
  const version = input.scoringVersion || RISK_CONFIG.scoringVersion;
  const findings = input.findings || [];

  let verifiedCount = 0;
  let unverifiedCount = 0;
  let criticalCount = 0;
  let highCount = 0;

  const processedFindings: Finding[] = [];
  const categoryBuckets: Record<string, Finding[]> = {};

  // 1. Process Findings & Enforce Hard Evidence Rule
  for (const f of findings) {
    const categoryKey = (f.category || 'general').toLowerCase();
    if (!categoryBuckets[categoryKey]) {
      categoryBuckets[categoryKey] = [];
    }

    const isVerified = f.isVerified !== false && f.status !== 'DISMISSED';
    let contribution = 0.0;

    if (isVerified) {
      verifiedCount++;
      const baseWeight = RISK_CONFIG.severityWeights[f.severity] || 0.0;
      const modifier = f.signalType ? RISK_CONFIG.signalModifiers[f.signalType as RiskSignalType] || 1.0 : 1.0;
      contribution = Number((baseWeight * modifier).toFixed(2));

      if (f.severity === 'CRITICAL') criticalCount++;
      if (f.severity === 'HIGH') highCount++;
    } else {
      unverifiedCount++;
    }

    const processed: Finding = {
      ...f,
      isVerified,
      scoreContribution: contribution,
      scoringVersion: version,
    };

    processedFindings.push(processed);
    categoryBuckets[categoryKey].push(processed);
  }

  // 2. Compute Category Risk Scores
  const categoryScores: Record<string, CategoryRiskScore> = {};
  let totalWeightedScoreSum = 0.0;
  let totalWeightSum = 0.0;

  // Initialize standard categories from RISK_CONFIG if findings exist or defaults
  const allCategories = Array.from(
    new Set([...Object.keys(categoryBuckets), ...Object.keys(RISK_CONFIG.categoryWeights)])
  );

  for (const cat of allCategories) {
    const catFindings = categoryBuckets[cat] || [];
    const catWeight = RISK_CONFIG.categoryWeights[cat] || 1.0;

    const rawScore = catFindings.reduce((sum, f) => sum + (f.scoreContribution || 0), 0.0);
    const normalizedScore = Number(Math.min(100.0, rawScore).toFixed(2));

    categoryScores[cat] = {
      category: cat,
      rawScore: Number(rawScore.toFixed(2)),
      normalizedScore,
      weight: catWeight,
      findingsCount: catFindings.length,
    };

    // Only categories with findings or non-zero score contribute to weighted sum
    if (catFindings.length > 0) {
      totalWeightedScoreSum += normalizedScore * catWeight;
      totalWeightSum += catWeight;
    }
  }

  // 3. Compute Raw Overall Weighted Score (0 - 100)
  let rawOverallScore = 0.0;
  if (totalWeightSum > 0) {
    rawOverallScore = totalWeightedScoreSum / totalWeightSum;
  }

  let finalOverallScore = Number(Math.min(100.0, Math.max(0.0, rawOverallScore)).toFixed(2));
  const dominantRiskTriggers: string[] = [];

  // 4. Enforce Dominant-Risk Safeguards
  if (criticalCount >= 2) {
    if (finalOverallScore < RISK_CONFIG.dominantRiskRules.multipleCriticalMinFloor) {
      finalOverallScore = RISK_CONFIG.dominantRiskRules.multipleCriticalMinFloor;
      dominantRiskTriggers.push(
        `Dominant Risk Trigger: ${criticalCount} verified CRITICAL findings floor applied (Min floor: ${RISK_CONFIG.dominantRiskRules.multipleCriticalMinFloor}).`
      );
    }
  } else if (criticalCount === 1) {
    if (finalOverallScore < RISK_CONFIG.dominantRiskRules.singleCriticalMinFloor) {
      finalOverallScore = RISK_CONFIG.dominantRiskRules.singleCriticalMinFloor;
      dominantRiskTriggers.push(
        `Dominant Risk Trigger: 1 verified CRITICAL finding floor applied (Min floor: ${RISK_CONFIG.dominantRiskRules.singleCriticalMinFloor}).`
      );
    }
  } else if (highCount >= RISK_CONFIG.dominantRiskRules.highRiskThresholdCount) {
    if (finalOverallScore < RISK_CONFIG.dominantRiskRules.highRiskMinFloor) {
      finalOverallScore = RISK_CONFIG.dominantRiskRules.highRiskMinFloor;
      dominantRiskTriggers.push(
        `Dominant Risk Trigger: ${highCount} verified HIGH findings floor applied (Min floor: ${RISK_CONFIG.dominantRiskRules.highRiskMinFloor}).`
      );
    }
  }

  // 5. Assign Final Bounded Risk Band
  const riskBand = getRiskBandForScore(finalOverallScore);

  return {
    overallRiskScore: finalOverallScore,
    riskBand,
    scoringVersion: version,
    categoryScores,
    dominantRiskTriggers,
    totalFindingsCount: findings.length,
    verifiedFindingsCount: verifiedCount,
    unverifiedFindingsCount: unverifiedCount,
    findings: processedFindings,
  };
}
