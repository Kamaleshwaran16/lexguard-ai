import {
  ComplianceStatus,
  EvidenceCoverage,
  ContractEvidenceRef,
  AuthorityEvidenceRef,
  RetrievedKnowledgeChunk,
} from '@/types';
import { ExtractedContractClause } from './matcher';
import { logger } from '@/lib/logger';

export interface RawAIComplianceOutput {
  requirementId: string;
  applicability: 'APPLICABLE' | 'NOT_APPLICABLE' | 'INSUFFICIENT_CONTEXT';
  status: ComplianceStatus;
  evidenceCoverage: EvidenceCoverage;
  confidence: number;
  rationale: string;
  citedClauseIds: string[];
  citedAuthorityChunkIds: string[];
  missingElements: string[];
  uncertainties: string[];
}

export interface ValidatedComplianceResult {
  status: ComplianceStatus;
  applicability: 'APPLICABLE' | 'NOT_APPLICABLE' | 'INSUFFICIENT_CONTEXT';
  evidenceCoverage: EvidenceCoverage;
  confidence: number;
  rationale: string;
  contractEvidence: ContractEvidenceRef[];
  authorityEvidence: AuthorityEvidenceRef[];
  missingElements: string[];
  uncertainties: string[];
  citationValidationPassed: boolean;
}

export function validateComplianceOutputAndEnforceInvariants(
  rawOutput: RawAIComplianceOutput,
  availableClauses: ExtractedContractClause[],
  retrievedAuthorityChunks: RetrievedKnowledgeChunk[]
): ValidatedComplianceResult {
  const verifiedContractEvidence: ContractEvidenceRef[] = [];
  const verifiedAuthorityEvidence: AuthorityEvidenceRef[] = [];
  let citationValidationPassed = true;

  // 1. Programmatic Verification of Cited Contract Clauses
  rawOutput.citedClauseIds.forEach((clauseId) => {
    const matchClause = availableClauses.find(
      (c) => c.id === clauseId || c.stableClauseId === clauseId
    );

    if (matchClause) {
      verifiedContractEvidence.push({
        clauseId: matchClause.id,
        stableClauseId: matchClause.stableClauseId,
        pageStart: matchClause.pageStart,
        pageEnd: matchClause.pageEnd,
        excerpt: matchClause.rawText.length > 300 ? `${matchClause.rawText.slice(0, 300)}...` : matchClause.rawText,
      });
    } else {
      logger.warn(`Hallucinated or invalid clause ID cited by LLM: ${clauseId}`);
      citationValidationPassed = false;
    }
  });

  // 2. Programmatic Verification of Cited RAG Authority Chunks
  rawOutput.citedAuthorityChunkIds.forEach((chunkId) => {
    const matchChunk = retrievedAuthorityChunks.find((c) => c.chunkId === chunkId);
    if (matchChunk) {
      verifiedAuthorityEvidence.push({
        chunkId: matchChunk.chunkId,
        sourceId: matchChunk.sourceId,
        authorityTier: matchChunk.authorityTier,
        sectionReference: matchChunk.sectionReference,
        excerpt: matchChunk.chunkText.length > 300 ? `${matchChunk.chunkText.slice(0, 300)}...` : matchChunk.chunkText,
        rrfScore: matchChunk.rrfScore,
      });
    } else {
      logger.warn(`Hallucinated or invalid RAG authority chunk ID cited by LLM: ${chunkId}`);
      citationValidationPassed = false;
    }
  });

  // 3. Determine Effective Evidence Coverage
  let effectiveCoverage: EvidenceCoverage = rawOutput.evidenceCoverage;
  if (verifiedContractEvidence.length === 0) {
    effectiveCoverage = 'NONE';
  }

  // 4. MANDATORY HARD ABSENCE INVARIANT ENFORCEMENT
  // If zero valid contract clauses exist or evidence coverage is NONE, system MUST NOT allow SATISFIED or NOT_SATISFIED
  let effectiveStatus: ComplianceStatus = rawOutput.status;

  if (effectiveCoverage === 'NONE' || verifiedContractEvidence.length === 0) {
    if (effectiveStatus === 'SATISFIED' || effectiveStatus === 'NOT_SATISFIED' || effectiveStatus === 'PARTIALLY_SATISFIED') {
      logger.warn('HARD ABSENCE INVARIANT TRIGGERED: Contract evidence is absent. Overriding AI status to INSUFFICIENT_EVIDENCE');
      effectiveStatus = 'INSUFFICIENT_EVIDENCE';
      if (!rawOutput.uncertainties.includes('No matching contract clause evidence found in document text.')) {
        rawOutput.uncertainties.push('No matching contract clause evidence found in document text.');
      }
    }
  }

  return {
    status: effectiveStatus,
    applicability: rawOutput.applicability,
    evidenceCoverage: effectiveCoverage,
    confidence: Number(rawOutput.confidence.toFixed(2)),
    rationale: rawOutput.rationale,
    contractEvidence: verifiedContractEvidence,
    authorityEvidence: verifiedAuthorityEvidence,
    missingElements: rawOutput.missingElements || [],
    uncertainties: rawOutput.uncertainties || [],
    citationValidationPassed,
  };
}
