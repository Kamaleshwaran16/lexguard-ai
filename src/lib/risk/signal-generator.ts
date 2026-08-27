import { ComplianceAssessment, ClauseIntelligence, Finding, FindingSeverity, IssueType } from '@/types';
import { RiskSignalType } from '@/config/risk';

export interface ExtractedContractClauseRef {
  id: string;
  stableClauseId: string;
  rawText: string;
  classifiedCategory?: string | null;
}

export function generateRiskSignalsFromAssessmentsAndClauses(
  reviewId: string,
  documentId: string,
  assessments: ComplianceAssessment[],
  clauseIntelligenceList: ClauseIntelligence[],
  clauses: ExtractedContractClauseRef[]
): Finding[] {
  const findings: Finding[] = [];
  const now = new Date().toISOString();

  // 1. Primary Risk Signals: Generated from Phase 7 Compliance Assessments
  for (const a of assessments) {
    const req = a.requirement;
    const reqCode = req?.requirementCode || a.requirementId;
    const title = req?.title || 'Compliance Requirement';
    const category = (req?.targetClauseCategories?.[0] || 'compliance').toLowerCase();
    const hasEvidence = a.contractEvidence && a.contractEvidence.length > 0;
    const primaryClauseId = hasEvidence ? a.contractEvidence[0].clauseId : null;

    let signalType: RiskSignalType | null = null;
    let issueType: IssueType = 'compliance_gap';
    let severity: FindingSeverity = 'MEDIUM';
    let findingStatement = '';
    const rationale = a.rationale;
    let recommendation = '';

    if (a.status === 'NOT_SATISFIED') {
      if (a.evidenceCoverage === 'FULL') {
        signalType = 'EXPLICIT_CONFLICT';
        issueType = 'conflict';
        severity = req?.authorityTier === 'TIER_1' ? 'CRITICAL' : 'HIGH';
        findingStatement = `Explicit conflict identified against requirement ${reqCode} (${title}).`;
        recommendation = `Amend contract clause to align fully with statutory requirement ${req?.sectionReference || reqCode}.`;
      } else {
        signalType = 'MISSING_REQUIREMENT';
        issueType = 'missing_clause';
        severity = req?.mandatory ? 'CRITICAL' : 'HIGH';
        findingStatement = `Mandatory requirement ${reqCode} (${title}) is not satisfied.`;
        recommendation = `Incorporate standard required provision into contract text.`;
      }
    } else if (a.status === 'PARTIALLY_SATISFIED') {
      signalType = 'WEAK_PROTECTION';
      issueType = 'weak_clause';
      severity = 'MEDIUM';
      findingStatement = `Weak or incomplete protection under requirement ${reqCode} (${title}).`;
      recommendation = `Strengthen contract language to cover all required elements: ${(a.missingElements || []).join(', ')}.`;
    } else if (a.evidenceCoverage === 'CONFLICTING') {
      signalType = 'CONTRADICTION';
      issueType = 'conflict';
      severity = 'HIGH';
      findingStatement = `Contradictory contractual provisions detected for requirement ${reqCode} (${title}).`;
      recommendation = `Reconcile conflicting clauses within contract text.`;
    } else if (a.status === 'INSUFFICIENT_EVIDENCE' && req?.mandatory) {
      signalType = 'MISSING_REQUIREMENT';
      issueType = 'missing_clause';
      severity = 'HIGH';
      findingStatement = `Mandatory requirement ${reqCode} (${title}) lacks matching contract clause evidence.`;
      recommendation = `Request addition of standard compliance clause to contract.`;
    }

    if (signalType) {
      findings.push({
        id: `find-comp-${a.id}`,
        reviewId,
        documentId,
        primaryClauseId,
        complianceAssessmentId: a.id,
        category,
        issueType,
        signalType,
        severity,
        confidence: a.confidence,
        findingStatement,
        rationale,
        recommendation,
        status: 'NEW',
        remediationDraft: null,
        prioritizationScore: 0,
        scoringVersion: 'v1.0.0',
        isVerified: hasEvidence || a.status === 'NOT_SATISFIED', // Hard Evidence Rule
        createdAt: now,
      });
    }
  }

  // 2. Secondary Risk Signals: Derived from Phase 5 Clause Intelligence
  for (const ci of clauseIntelligenceList) {
    const matchingClause = clauses.find((c) => c.id === ci.clauseId);
    if (!matchingClause) continue;

    const category = (ci.category || 'general').toLowerCase();

    // Check for excessive liability or indemnity exposure
    if (category === 'liability' && ci.clauseType === 'prohibition') {
      findings.push({
        id: `find-ci-${ci.id}-exp`,
        reviewId,
        documentId,
        primaryClauseId: ci.clauseId,
        category: 'liability',
        issueType: 'exposure',
        signalType: 'EXCESSIVE_EXPOSURE',
        severity: 'HIGH',
        confidence: ci.confidence,
        findingStatement: `Excessive liability waiver or absolute disclaimer in clause ${matchingClause.stableClauseId}.`,
        rationale: `Clause contains absolute liability disclaimers that may unbalance legal risk allocation.`,
        recommendation: `Insert standard liability cap carve-outs for data breaches and willful misconduct.`,
        status: 'NEW',
        remediationDraft: null,
        prioritizationScore: 0,
        scoringVersion: 'v1.0.0',
        isVerified: true,
        createdAt: now,
      });
    }

    // Check for unbalanced indemnity obligations
    if (category === 'indemnification' && ci.clauseType === 'obligation' && !ci.attributes?.containsIndemnity) {
      findings.push({
        id: `find-ci-${ci.id}-unb`,
        reviewId,
        documentId,
        primaryClauseId: ci.clauseId,
        category: 'indemnification',
        issueType: 'unusual_provision',
        signalType: 'UNBALANCED_OBLIGATION',
        severity: 'MEDIUM',
        confidence: ci.confidence,
        findingStatement: `Unilateral indemnification burden detected in clause ${matchingClause.stableClauseId}.`,
        rationale: `Indemnification clause imposes unilateral defense duties on customer without mutual vendor indemnity.`,
        recommendation: `Request mutual indemnification terms for IP infringement claims.`,
        status: 'NEW',
        remediationDraft: null,
        prioritizationScore: 0,
        scoringVersion: 'v1.0.0',
        isVerified: true,
        createdAt: now,
      });
    }
  }

  return findings;
}
