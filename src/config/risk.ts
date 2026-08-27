import { FindingSeverity } from '@/types';

export type RiskSignalType = 
  | 'MISSING_REQUIREMENT'
  | 'WEAK_PROTECTION'
  | 'EXPLICIT_CONFLICT'
  | 'AMBIGUOUS_LANGUAGE'
  | 'UNBALANCED_OBLIGATION'
  | 'EXCESSIVE_EXPOSURE'
  | 'CONTRADICTION'
  | 'CONCENTRATION';

export type RiskBandType = 'LOW' | 'MODERATE' | 'ELEVATED' | 'HIGH' | 'CRITICAL';

export interface RiskConfigSchema {
  scoringVersion: string;
  severityWeights: Record<FindingSeverity, number>;
  signalModifiers: Record<RiskSignalType, number>;
  categoryWeights: Record<string, number>;
  scoreBands: Array<{
    band: RiskBandType;
    minScore: number;
    maxScore: number;
    description: string;
  }>;
  dominantRiskRules: {
    singleCriticalMinFloor: number;
    multipleCriticalMinFloor: number;
    highRiskThresholdCount: number;
    highRiskMinFloor: number;
  };
}

export const RISK_CONFIG: RiskConfigSchema = {
  scoringVersion: 'v1.0.0',

  // Base point contributions for severity levels
  severityWeights: {
    CRITICAL: 25.0,
    HIGH: 15.0,
    MEDIUM: 8.0,
    LOW: 3.0,
    INFORMATIONAL: 0.0,
  },

  // Signal type multipliers
  signalModifiers: {
    EXPLICIT_CONFLICT: 1.3,
    MISSING_REQUIREMENT: 1.25,
    CONTRADICTION: 1.2,
    EXCESSIVE_EXPOSURE: 1.15,
    UNBALANCED_OBLIGATION: 1.1,
    WEAK_PROTECTION: 1.0,
    AMBIGUOUS_LANGUAGE: 0.9,
    CONCENTRATION: 0.85,
  },

  // Normalized weightings for legal categories when computing overall weighted average
  categoryWeights: {
    data_protection: 1.3,
    information_security: 1.2,
    liability: 1.25,
    indemnification: 1.15,
    termination: 1.0,
    confidentiality: 0.9,
    intellectual_property: 1.1,
    compliance: 1.0,
    general: 0.8,
  },

  // Score Bands (0 - 100 Risk Score)
  scoreBands: [
    { band: 'LOW', minScore: 0.0, maxScore: 20.0, description: 'Low contractual risk profile; minor standard provisions.' },
    { band: 'MODERATE', minScore: 20.01, maxScore: 40.0, description: 'Moderate risk profile; standard commercial gaps identified.' },
    { band: 'ELEVATED', minScore: 40.01, maxScore: 60.0, description: 'Elevated risk profile; notable exposures require negotiator review.' },
    { band: 'HIGH', minScore: 60.01, maxScore: 80.0, description: 'High risk profile; significant statutory or commercial gaps detected.' },
    { band: 'CRITICAL', minScore: 80.01, maxScore: 100.0, description: 'Critical risk profile; unacceptable statutory violation or exposure.' },
  ],

  // Dominant-Risk Rules preventing high-impact issues from being mathematically drowned out
  dominantRiskRules: {
    singleCriticalMinFloor: 65.0, // 1 Critical finding forces at least HIGH risk band
    multipleCriticalMinFloor: 82.0, // 2+ Critical findings force CRITICAL risk band
    highRiskThresholdCount: 3,
    highRiskMinFloor: 62.0,
  },
};

export function getRiskBandForScore(score: number): RiskBandType {
  const clamped = Math.max(0, Math.min(100, score));
  for (const b of RISK_CONFIG.scoreBands) {
    if (clamped >= b.minScore && clamped <= b.maxScore) {
      return b.band;
    }
  }
  return clamped > 80 ? 'CRITICAL' : 'LOW';
}
