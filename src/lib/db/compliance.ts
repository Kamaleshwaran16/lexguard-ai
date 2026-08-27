import { SupabaseClient } from '@supabase/supabase-js';
import {
  ComplianceRequirement,
  ComplianceAssessment,
  HumanAssessmentStatus,
  AuthorityTier,
  ComplianceStatus,
  RequirementApplicability,
  EvidenceCoverage,
  ContractEvidenceRef,
  AuthorityEvidenceRef,
} from '@/types';
import { BASELINE_COMPLIANCE_REQUIREMENTS } from '@/config/compliance-requirements';
import { logger } from '@/lib/logger';

const memoryAssessments: ComplianceAssessment[] = [
  {
    id: 'ca-001-gdpr-33',
    reviewId: 'rev-001-gdpr-dpa',
    documentId: 'doc-001-sample',
    requirementId: 'req-gdpr-33-02',
    analysisRunId: 'run-001-sample',
    status: 'NOT_SATISFIED',
    applicability: 'APPLICABLE',
    evidenceCoverage: 'PARTIAL',
    confidence: 0.95,
    rationale: 'Contract specifies a 10 business day breach notification timeline, which explicitly violates Article 33(2) requiring notification without undue delay.',
    contractEvidence: [
      {
        clauseId: 'c-001-breach-notice',
        stableClauseId: 'sec-12-4',
        pageStart: 8,
        pageEnd: 8,
        excerpt: 'In the event of a confirmed Security Incident, Vendor shall notify Customer within ten (10) business days...',
      },
    ],
    authorityEvidence: [
      {
        chunkId: 'chk-gdpr-33-2',
        sourceId: 'src-eurlex-gdpr-2016-679',
        authorityTier: 'TIER_1',
        sectionReference: 'Article 33(2)',
        excerpt: 'The processor shall notify the controller without undue delay after becoming aware of a personal data breach.',
        rrfScore: 0.032,
      },
    ],
    missingElements: ['Immediate notification without undue delay'],
    uncertainties: [],
    humanStatus: 'UNREVIEWED',
    reviewerComment: null,
    reviewerId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ca-002-gdpr-28',
    reviewId: 'rev-001-gdpr-dpa',
    documentId: 'doc-001-sample',
    requirementId: 'req-gdpr-28-03',
    analysisRunId: 'run-001-sample',
    status: 'SATISFIED',
    applicability: 'APPLICABLE',
    evidenceCoverage: 'FULL',
    confidence: 0.92,
    rationale: 'Contract requires processor to process data only on documented instructions from the controller, satisfying Article 28(3)(a).',
    contractEvidence: [
      {
        clauseId: 'c-003-data-processing',
        stableClauseId: 'sec-4-1',
        pageStart: 3,
        pageEnd: 3,
        excerpt: 'Vendor shall process Customer Personal Data solely on documented instructions from Customer...',
      },
    ],
    authorityEvidence: [
      {
        chunkId: 'chk-gdpr-28-3a',
        sourceId: 'src-eurlex-gdpr-2016-679',
        authorityTier: 'TIER_1',
        sectionReference: 'Article 28(3)(a)',
        excerpt: 'processes the personal data only on documented instructions from the controller...',
        rrfScore: 0.035,
      },
    ],
    missingElements: [],
    uncertainties: [],
    humanStatus: 'CONFIRMED',
    reviewerComment: 'Verified compliant during preliminary legal review.',
    reviewerId: 'usr-dev-001',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export async function listActiveComplianceRequirements(
  supabase: SupabaseClient,
  profileId?: string | null
): Promise<ComplianceRequirement[]> {
  try {
    let query = supabase.from('compliance_requirements').select('*').eq('is_active', true);
    if (profileId) {
      query = query.eq('profile_id', profileId);
    }

    const { data, error } = await query;
    if (!error && data && data.length > 0) {
      return data.map((row) => mapRequirementRow(row as Record<string, unknown>));
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('Failed to load compliance requirements from DB, returning baseline registry', { error: msg });
  }

  return BASELINE_COMPLIANCE_REQUIREMENTS;
}

export async function saveComplianceAssessmentRecord(
  supabase: SupabaseClient,
  assessment: Omit<ComplianceAssessment, 'id' | 'createdAt' | 'updatedAt'>
): Promise<ComplianceAssessment> {
  const newId = `assess-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const now = new Date().toISOString();

  const record: ComplianceAssessment = {
    ...assessment,
    id: newId,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const { data, error } = await supabase
      .from('compliance_assessments')
      .upsert(
        {
          review_id: assessment.reviewId,
          document_id: assessment.documentId || null,
          requirement_id: assessment.requirementId,
          analysis_run_id: assessment.analysisRunId || null,
          status: assessment.status,
          applicability: assessment.applicability,
          evidence_coverage: assessment.evidenceCoverage,
          confidence: assessment.confidence,
          rationale: assessment.rationale,
          contract_evidence: JSON.stringify(assessment.contractEvidence),
          authority_evidence: JSON.stringify(assessment.authorityEvidence),
          missing_elements: JSON.stringify(assessment.missingElements),
          uncertainties: JSON.stringify(assessment.uncertainties),
          human_status: assessment.humanStatus || 'UNREVIEWED',
          reviewer_comment: assessment.reviewerComment || null,
          reviewer_id: assessment.reviewerId || null,
        },
        { onConflict: 'review_id,requirement_id,analysis_run_id' }
      )
      .select('*')
      .single();

    if (!error && data) {
      const mapped = mapAssessmentRow(data as Record<string, unknown>);
      memoryAssessments.push(mapped);
      return mapped;
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('Failed to insert compliance assessment into DB, caching in memory', { error: msg });
  }

  memoryAssessments.push(record);
  return record;
}

export async function getComplianceAssessmentsByReviewId(
  supabase: SupabaseClient,
  reviewId: string
): Promise<ComplianceAssessment[]> {
  try {
    const { data, error } = await supabase
      .from('compliance_assessments')
      .select(`
        *,
        compliance_requirements (*)
      `)
      .eq('review_id', reviewId)
      .order('created_at', { ascending: true });

    if (!error && data && data.length > 0) {
      return data.map((item) => {
        const row = item as Record<string, unknown>;
        const mapped = mapAssessmentRow(row);
        if (row.compliance_requirements) {
          mapped.requirement = mapRequirementRow(row.compliance_requirements as Record<string, unknown>);
        }
        return mapped;
      });
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('Failed to fetch compliance assessments from DB, returning in-memory fallback', { error: msg });
  }

  return memoryAssessments.filter((a) => a.reviewId === reviewId);
}

export async function updateComplianceAssessmentHumanStatus(
  supabase: SupabaseClient,
  assessmentId: string,
  humanStatus: HumanAssessmentStatus,
  comment?: string | null,
  reviewerId?: string | null
): Promise<void> {
  try {
    await supabase
      .from('compliance_assessments')
      .update({
        human_status: humanStatus,
        reviewer_comment: comment || null,
        reviewer_id: reviewerId || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', assessmentId);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('Failed to update human review status in DB', { error: msg });
  }

  const match = memoryAssessments.find((a) => a.id === assessmentId);
  if (match) {
    match.humanStatus = humanStatus;
    if (comment !== undefined) match.reviewerComment = comment;
    if (reviewerId !== undefined) match.reviewerId = reviewerId;
  }
}

export function getMemoryAssessments(): ComplianceAssessment[] {
  return memoryAssessments;
}

function mapRequirementRow(row: Record<string, unknown>): ComplianceRequirement {
  return {
    id: String(row.id),
    profileId: row.profile_id ? String(row.profile_id) : null,
    sourceId: row.source_id ? String(row.source_id) : null,
    requirementCode: String(row.requirement_code),
    title: String(row.title || row.requirement_code),
    authorityTier: (row.authority_tier as AuthorityTier) || 'TIER_1',
    jurisdiction: String(row.jurisdiction || 'EU-GDPR'),
    sectionReference: String(row.section_reference || ''),
    requirementText: String(row.requirement_text || row.description || ''),
    mandatory: Boolean(row.mandatory ?? true),
    targetClauseCategories: Array.isArray(row.target_clause_categories)
      ? (row.target_clause_categories as string[])
      : [],
    requiredElements: Array.isArray(row.required_elements) ? (row.required_elements as string[]) : [],
    disqualifyingPatterns: Array.isArray(row.disqualifying_patterns) ? (row.disqualifying_patterns as string[]) : [],
    expectedEvidenceCharacteristics: Array.isArray(row.expected_evidence_characteristics)
      ? (row.expected_evidence_characteristics as string[])
      : [],
    isActive: Boolean(row.is_active ?? true),
  };
}

function mapAssessmentRow(row: Record<string, unknown>): ComplianceAssessment {
  let contractEvidence: ContractEvidenceRef[] = [];
  try {
    contractEvidence = typeof row.contract_evidence === 'string' ? JSON.parse(row.contract_evidence) : (row.contract_evidence as ContractEvidenceRef[]) || [];
  } catch {
    contractEvidence = [];
  }

  let authorityEvidence: AuthorityEvidenceRef[] = [];
  try {
    authorityEvidence = typeof row.authority_evidence === 'string' ? JSON.parse(row.authority_evidence) : (row.authority_evidence as AuthorityEvidenceRef[]) || [];
  } catch {
    authorityEvidence = [];
  }

  let missingElements: string[] = [];
  try {
    missingElements = typeof row.missing_elements === 'string' ? JSON.parse(row.missing_elements) : (row.missing_elements as string[]) || [];
  } catch {
    missingElements = [];
  }

  let uncertainties: string[] = [];
  try {
    uncertainties = typeof row.uncertainties === 'string' ? JSON.parse(row.uncertainties) : (row.uncertainties as string[]) || [];
  } catch {
    uncertainties = [];
  }

  return {
    id: String(row.id),
    reviewId: String(row.review_id),
    documentId: row.document_id ? String(row.document_id) : null,
    requirementId: String(row.requirement_id),
    analysisRunId: row.analysis_run_id ? String(row.analysis_run_id) : null,
    status: row.status as ComplianceStatus,
    applicability: row.applicability as RequirementApplicability,
    evidenceCoverage: row.evidence_coverage as EvidenceCoverage,
    confidence: Number(row.confidence || 0),
    rationale: String(row.rationale),
    contractEvidence,
    authorityEvidence,
    missingElements,
    uncertainties,
    humanStatus: (row.human_status as HumanAssessmentStatus) || 'UNREVIEWED',
    reviewerComment: row.reviewer_comment ? String(row.reviewer_comment) : null,
    reviewerId: row.reviewer_id ? String(row.reviewer_id) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}
