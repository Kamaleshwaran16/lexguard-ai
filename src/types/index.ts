import { REVIEW_CONFIG } from '@/config/review';

export interface User {
  id: string;
  email: string;
  fullName: string | null;
  organizationId: string | null;
  role: 'OWNER' | 'ADMIN' | 'REVIEWER' | 'VIEWER';
  createdAt: string;
  updatedAt?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt?: string;
}

export type ReviewStatus = 
  | 'DRAFT' 
  | 'PROCESSING' 
  | 'IN_REVIEW' 
  | 'COMPLETED' 
  | 'FAILED' 
  | 'UPLOADING'
  | 'ANALYZED';

export type RiskBand = 'LOW' | 'MODERATE' | 'ELEVATED' | 'HIGH' | 'CRITICAL';

export interface ReviewProfile {
  id: string;
  name: string;
  description: string | null;
  jurisdiction: string;
  contractType: string;
}

export interface Review {
  id: string;
  organizationId: string;
  profileId: string | null;
  title: string;
  status: ReviewStatus;
  overallRiskScore: number | null;
  riskBand: RiskBand | null;
  createdBy: string;
  createdById?: string;
  createdAt: string;
  updatedAt?: string;
  completedAt?: string | null;
  categoryScores?: Record<string, CategoryRiskScore> | null;
  dominantRiskTriggers?: string[] | null;
  scoringVersion?: string | null;
}

export type ContentType = 'application/pdf' | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export interface Document {
  id: string;
  reviewId: string;
  filename: string;
  fileSizeBytes: number;
  contentType: ContentType;
  storageKey: string;
  sha256Checksum: string;
  checksumSha256?: string;
  pageCount?: number | null;
  wordCount?: number | null;
  language?: string | null;
  processingStatus: 'PENDING' | 'PROCESSING' | 'EXTRACTED' | 'FAILED';
  createdAt: string;
  uploadedAt?: string;
}

export interface DocumentPage {
  id: string;
  documentId: string;
  pageNumber: number;
  extractedText: string;
  isEstimatedPage: boolean;
  characterCount: number;
}

export interface DocumentSection {
  id: string;
  documentId: string;
  sectionNumber: string | null;
  headingTitle: string;
  sequenceOrder: number;
}

export interface Clause {
  id: string;
  sectionId: string;
  documentId: string;
  stableClauseId: string;
  rawText: string;
  pageStart: number;
  pageEnd: number;
  classifiedCategory?: string | null;
  classificationConfidence?: number | null;
  sectionTitle?: string;
  sectionNumber?: string;
  createdAt?: string;
}

export type ClauseCategory = typeof REVIEW_CONFIG.clauseTaxonomy[number] | string;

export type ClauseType = 
  | 'obligation' 
  | 'permission' 
  | 'prohibition' 
  | 'definition' 
  | 'condition' 
  | 'representation' 
  | 'warranty' 
  | 'remedy' 
  | 'process' 
  | 'exception';

export interface ClauseAttributes {
  containsDataProcessing: boolean;
  containsSecurityObligation: boolean;
  containsRetentionRequirement: boolean;
  containsDeletionRequirement: boolean;
  containsAuditRight: boolean;
  containsSubcontractingProvision: boolean;
  containsLiabilityAllocation: boolean;
  containsIndemnity: boolean;
  containsTerminationRight: boolean;
  containsIPOwnership: boolean;
}

export interface ClauseIntelligence {
  id: string;
  clauseId: string;
  analysisRunId: string | null;
  promptVersionId: string | null;
  category: ClauseCategory;
  clauseType: ClauseType;
  confidence: number;
  attributes: ClauseAttributes;
  processingStatus: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  errorMessage: string | null;
  provider: string;
  modelName: string;
  createdAt: string;
  updatedAt: string;
}

// Issues, Findings & Evidence
export type IssueType = 
  | 'missing_clause' 
  | 'weak_clause' 
  | 'ambiguous_clause' 
  | 'conflict' 
  | 'exposure' 
  | 'compliance_gap' 
  | 'unusual_provision';

export type RiskSignalType = 
  | 'MISSING_REQUIREMENT'
  | 'WEAK_PROTECTION'
  | 'EXPLICIT_CONFLICT'
  | 'AMBIGUOUS_LANGUAGE'
  | 'UNBALANCED_OBLIGATION'
  | 'EXCESSIVE_EXPOSURE'
  | 'CONTRADICTION'
  | 'CONCENTRATION';

export type FindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFORMATIONAL';

export type FindingStatus = 'NEW' | 'IN_REVIEW' | 'CONFIRMED' | 'DISMISSED' | 'EDITED' | 'ESCALATED';

export interface Finding {
  id: string;
  reviewId: string;
  documentId?: string | null;
  primaryClauseId: string | null;
  complianceAssessmentId?: string | null;
  analysisRunId?: string | null;
  category: string;
  issueType: IssueType;
  signalType?: RiskSignalType;
  severity: FindingSeverity;
  scoreContribution?: number;
  confidence: number;
  findingStatement: string;
  rationale: string;
  recommendation: string;
  status: FindingStatus;
  remediationDraft: string | null;
  prioritizationScore: number;
  scoringVersion?: string;
  isVerified?: boolean;
  originalSeverity?: FindingSeverity | null;
  originalScoreContribution?: number | null;
  overriddenBy?: string | null;
  overrideReason?: string | null;
  overriddenAt?: string | null;
  createdAt: string;
}

export interface CategoryRiskScore {
  category: string;
  rawScore: number;
  normalizedScore: number;
  weight: number;
  findingsCount: number;
}

export interface RiskEngineCalculationResult {
  overallRiskScore: number;
  riskBand: RiskBand;
  scoringVersion: string;
  categoryScores: Record<string, CategoryRiskScore>;
  dominantRiskTriggers: string[];
  totalFindingsCount: number;
  verifiedFindingsCount: number;
  unverifiedFindingsCount: number;
  findings: Finding[];
}

export type EvidenceType = 'CONTRACT_EXCERPT' | 'COMPLIANCE_SOURCE' | 'PLAYBOOK_RULE';

export interface FindingEvidence {
  id: string;
  findingId: string;
  clauseId: string | null;
  knowledgeChunkId: string | null;
  evidenceType: EvidenceType;
  pageNumber: number | null;
  excerpt: string;
  relevanceScore: number | null;
}

// Knowledge Base & RAG
export type AuthorityTier = 'TIER_1' | 'TIER_2' | 'TIER_3';
export type IngestionStatus = 'DISCOVERED' | 'VERIFIED' | 'INGESTED' | 'ACTIVE' | 'SUPERSEDED' | 'ARCHIVED';

export interface KnowledgeSource {
  id: string;
  organizationId: string | null;
  authorityTier: AuthorityTier;
  title: string;
  authority: string;
  jurisdiction: string;
  documentType: string;
  version: string;
  effectiveDate: string;
  status: 'ACTIVE' | 'DRAFT' | 'DEPRECATED';
  ingestionStatus: IngestionStatus;
  canonicalUrl: string | null;
  contentChecksum: string | null;
  chunkCount: number;
  createdAt: string;
}

export interface KnowledgeChunk {
  id: string;
  sourceId: string;
  sectionReference: string;
  chunkText: string;
  embeddingModel: string;
  embeddingDimension: number;
  embeddingVersion: string;
  chunkSequence: number;
  tokenCount: number;
}

export interface RetrievalOptions {
  jurisdiction?: string;
  category?: string;
  topK?: number;
}

export interface RetrievedKnowledgeChunk {
  chunkId: string;
  sourceId: string;
  authorityTier: AuthorityTier;
  sectionReference: string;
  chunkText: string;
  rrfScore: number;
  vectorRank: number | null;
  lexicalRank: number | null;
  authority: string;
  jurisdiction: string;
  canonicalUrl: string | null;
  sourceVersion: string;
}

// Phase 7 Compliance Analysis Types
export type ComplianceStatus = 
  | 'SATISFIED' 
  | 'PARTIALLY_SATISFIED' 
  | 'NOT_SATISFIED' 
  | 'NOT_APPLICABLE' 
  | 'INSUFFICIENT_EVIDENCE';

export type RequirementApplicability = 
  | 'APPLICABLE' 
  | 'NOT_APPLICABLE' 
  | 'INSUFFICIENT_CONTEXT';

export type EvidenceCoverage = 
  | 'FULL' 
  | 'PARTIAL' 
  | 'NONE' 
  | 'CONFLICTING';

export type HumanAssessmentStatus = 
  | 'UNREVIEWED' 
  | 'CONFIRMED' 
  | 'DISMISSED' 
  | 'FLAGGED';

export interface ContractEvidenceRef {
  clauseId: string;
  stableClauseId: string;
  pageStart: number;
  pageEnd: number;
  excerpt: string;
}

export interface AuthorityEvidenceRef {
  chunkId: string;
  sourceId: string;
  authorityTier: AuthorityTier;
  sectionReference: string;
  excerpt: string;
  rrfScore: number;
}

export interface ComplianceRequirement {
  id: string;
  profileId: string | null;
  sourceId: string | null;
  requirementCode: string;
  title: string;
  authorityTier: AuthorityTier;
  jurisdiction: string;
  sectionReference: string;
  requirementText: string;
  mandatory: boolean;
  targetClauseCategories: string[];
  requiredElements: string[];
  disqualifyingPatterns: string[];
  expectedEvidenceCharacteristics: string[];
  isActive: boolean;
}

export interface ComplianceAssessment {
  id: string;
  reviewId: string;
  documentId: string | null;
  requirementId: string;
  analysisRunId: string | null;
  status: ComplianceStatus;
  applicability: RequirementApplicability;
  evidenceCoverage: EvidenceCoverage;
  confidence: number;
  rationale: string;
  contractEvidence: ContractEvidenceRef[];
  authorityEvidence: AuthorityEvidenceRef[];
  missingElements: string[];
  uncertainties: string[];
  humanStatus: HumanAssessmentStatus;
  reviewerComment: string | null;
  reviewerId: string | null;
  createdAt: string;
  updatedAt: string;
  requirement?: ComplianceRequirement;
}

// Analysis & Audit Trail
export interface AnalysisRun {
  id: string;
  reviewId: string;
  documentId?: string | null;
  modelProvider: string;
  modelName: string;
  promptVersion: string;
  knowledgeBaseVersion: string | null;
  totalPromptTokens: number | null;
  totalCompletionTokens: number | null;
  estimatedCostUsd: number | null;
  executionTimeMs: number | null;
  status: 'RUNNING' | 'COMPLETED' | 'PARTIAL' | 'FAILED';
  errorLog: string | null;
  clausesAttempted?: number;
  clausesCompleted?: number;
  clausesFailed?: number;
  requirementsAttempted?: number;
  requirementsCompleted?: number;
  requirementsFailed?: number;
  startedAt: string;
}

export type ReviewerActionType = 
  | 'CONFIRM' 
  | 'DISMISS' 
  | 'EDIT_SEVERITY' 
  | 'ADD_COMMENT' 
  | 'ESCALATE' 
  | 'REQUEST_REMEDIATION';

export interface ReviewerAction {
  id: string;
  findingId: string;
  userId: string;
  action: ReviewerActionType;
  previousStatus: FindingStatus | null;
  newStatus: FindingStatus;
  previousSeverity: FindingSeverity | null;
  newSeverity: FindingSeverity | null;
  reviewerComment: string | null;
  createdAt: string;
}

export interface Report {
  id: string;
  reviewId: string;
  generatedBy: string;
  reportVersion: string;
  format: 'PDF' | 'DOCX' | 'JSON';
  storageKey: string;
  snapshotData: Record<string, unknown>;
  createdAt: string;
}

// Server Action Generic Result Type
export interface ServerActionResult<T = unknown> {
  data?: T;
  error?: string;
}

// AI Remediation Assistant Domain Types
export type RemediationType =
  | 'ADD_MISSING_LANGUAGE'
  | 'STRENGTHEN_EXISTING_LANGUAGE'
  | 'CLARIFY_AMBIGUITY'
  | 'REMOVE_CONFLICT'
  | 'REBALANCE_OBLIGATION'
  | 'LIMIT_EXPOSURE'
  | 'ADD_PROCEDURAL_CONTROL'
  | 'REVIEW_WITH_COUNSEL';

export type RemediationStatus =
  | 'DRAFT'
  | 'REVIEWED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'NEEDS_REVISION';

export interface Remediation {
  id: string;
  findingId: string;
  complianceAssessmentId: string | null;
  reviewId: string;
  documentId: string | null;
  organizationId: string;
  remediationType: RemediationType;
  issueSummary: string;
  recommendedAction: string;
  suggestedLanguage: string | null;
  rationale: string;
  citedClauseIds: string[];
  citedAuthorityChunkIds: string[];
  confidence: number;
  caveats: string[];
  provider: string;
  modelName: string;
  promptVersion: string;
  analysisRunId: string | null;
  status: RemediationStatus;
  reviewerId: string | null;
  reviewerComment: string | null;
  createdAt: string;
  updatedAt: string;
}
