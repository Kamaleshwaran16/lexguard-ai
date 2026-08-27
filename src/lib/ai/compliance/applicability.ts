import { ComplianceRequirement, RequirementApplicability } from '@/types';

export interface ReviewContext {
  jurisdiction: string;
  contractType: string;
  reviewTitle: string;
}

export function evaluateDeterministicApplicability(
  requirement: ComplianceRequirement,
  context: ReviewContext
): RequirementApplicability | null {
  // If requirement jurisdiction is EU-GDPR and review jurisdiction is strictly local US with no international/privacy scope
  if (requirement.jurisdiction === 'EU-GDPR' && context.jurisdiction === 'US-DELAWARE-NO-GDPR') {
    return 'NOT_APPLICABLE';
  }

  // Contract type checks (e.g. DPA specific requirements on standard non-data NDAs)
  if (context.contractType === 'NDA' && requirement.requirementCode.startsWith('REQ-GDPR-28')) {
    return 'NOT_APPLICABLE';
  }

  // If requirement jurisdiction matches or review jurisdiction is compatible
  if (requirement.jurisdiction === context.jurisdiction || requirement.jurisdiction === 'GLOBAL') {
    return 'APPLICABLE';
  }

  // Fallthrough to AI contextual evaluation (Stage 2)
  return null;
}
