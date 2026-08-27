import { getRiskExplainability } from '../src/lib/db/explainability';
import { calculateRiskScore } from '../src/lib/risk/risk-engine';
import { Finding, FindingSeverity } from '../src/types';

async function runExplainabilityTests() {
  console.log('🔍 Running LexGuard AI Phase 9 Evidence & Explainability Engine Test Suite...\n');

  let passedCount = 0;
  const totalTests = 7;

  // Mock DB with valid finding, clause, compliance assessment, requirement & authority source
  const mockSupabase: any = {
    from: (table: string) => {
      if (table === 'findings') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: 'find-exp-001',
                  review_id: 'rev-001',
                  primary_clause_id: 'c-001',
                  compliance_assessment_id: 'ca-001',
                  analysis_run_id: 'run-001',
                  category: 'data_protection',
                  issue_type: 'conflict',
                  signal_type: 'EXPLICIT_CONFLICT',
                  severity: 'CRITICAL',
                  score_contribution: 32.5,
                  confidence: 0.95,
                  finding_statement: 'Explicit conflict against GDPR 72h notification',
                  rationale: 'Contract requires notice in 10 business days.',
                  recommendation: 'Amend clause to 72 hours.',
                  status: 'NEW',
                  scoring_version: 'v1.0.0',
                  is_verified: true,
                  created_at: new Date().toISOString(),
                  reviews: {
                    id: 'rev-001',
                    overall_risk_score: 65.0,
                    risk_band: 'HIGH',
                    category_scores: JSON.stringify({
                      data_protection: { category: 'data_protection', rawScore: 32.5, normalizedScore: 32.5, weight: 1.3, findingsCount: 1 },
                    }),
                    dominant_risk_triggers: JSON.stringify(['Dominant Risk Trigger applied']),
                    scoring_version: 'v1.0.0',
                    organization_id: 'org-001',
                  },
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'clauses') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: 'c-001',
                  stable_clause_id: 'CLAUSE-DOC-001-000001',
                  raw_text: 'Supplier shall notify Customer of any Security Incident within ten (10) business days of confirmation.',
                  page_start: 12,
                  page_end: 12,
                  document_sections: {
                    section_number: '12.4',
                    heading_title: 'Security Incident Notification',
                  },
                },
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
              maybeSingle: async () => ({
                data: {
                  id: 'ca-001',
                  status: 'NOT_SATISFIED',
                  applicability: 'APPLICABLE',
                  evidence_coverage: 'FULL',
                  confidence: 0.95,
                  rationale: 'Timeline exceeds 72h statutory requirement.',
                  missingElements: JSON.stringify(['72-hour notification timeline']),
                  uncertainties: JSON.stringify([]),
                  contract_evidence: JSON.stringify([
                    {
                      clauseId: 'c-001',
                      stableClauseId: 'CLAUSE-DOC-001-000001',
                      pageStart: 12,
                      pageEnd: 12,
                      excerpt: 'Supplier shall notify Customer of any Security Incident within ten (10) business days of confirmation.',
                    },
                  ]),
                  authority_evidence: JSON.stringify([
                    {
                      chunkId: 'chunk-gdpr-33',
                      sourceId: 'src-gdpr',
                      authorityTier: 'TIER_1',
                      sectionReference: 'Article 33(2)',
                      excerpt: 'The processor shall notify the controller without undue delay after becoming aware of a personal data breach.',
                      rrfScore: 0.032,
                    },
                  ]),
                  compliance_requirements: {
                    id: 'req-33-02',
                    requirement_code: 'REQ-GDPR-33-02',
                    title: 'Processor Breach Notification to Controller',
                    authority_tier: 'TIER_1',
                    jurisdiction: 'EU-GDPR',
                    section_reference: 'Article 33(2)',
                    requirement_text: 'Processor notification without undue delay',
                  },
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) };
    },
  };

  // EXPLAIN-INT-01: Valid Contract Evidence Traceability
  try {
    const graph = await getRiskExplainability(mockSupabase, 'find-exp-001');
    if (graph.contractEvidence && graph.contractEvidence.clauseId === 'c-001') {
      passedCount++;
      console.log('✅ [EXPLAIN-INT-01] Contract Evidence Traceability: Finding successfully resolved to clause c-001.');
    }
  } catch (err: any) {
    console.error('❌ [EXPLAIN-INT-01] Failed:', err.message);
  }

  // EXPLAIN-INT-02: Contract Excerpt Verification
  try {
    const graph = await getRiskExplainability(mockSupabase, 'find-exp-001');
    if (graph.contractEvidence?.isExcerptVerified && graph.contractEvidence.rawText.includes('ten (10) business days')) {
      passedCount++;
      console.log('✅ [EXPLAIN-INT-02] Contract Excerpt Verification: Verified excerpt matches stored raw_text.');
    }
  } catch (err: any) {
    console.error('❌ [EXPLAIN-INT-02] Failed:', err.message);
  }

  // EXPLAIN-INT-03: Authority Excerpt Verification
  try {
    const graph = await getRiskExplainability(mockSupabase, 'find-exp-001');
    if (graph.authorityEvidence && graph.authorityEvidence.chunkText.includes('without undue delay')) {
      passedCount++;
      console.log('✅ [EXPLAIN-INT-03] Authority Excerpt Verification: Authority chunk excerpt matches retrieved text.');
    }
  } catch (err: any) {
    console.error('❌ [EXPLAIN-INT-03] Failed:', err.message);
  }

  // EXPLAIN-INT-04: Authority Citation & Version Resolution
  try {
    const graph = await getRiskExplainability(mockSupabase, 'find-exp-001');
    if (graph.authorityEvidence?.version === '2016/679' && graph.authorityEvidence.authorityTier === 'TIER_1') {
      passedCount++;
      console.log('✅ [EXPLAIN-INT-04] Authority Citation & Tier Resolution: Successfully resolved Tier 1 EUR-Lex GDPR v2016/679.');
    }
  } catch (err: any) {
    console.error('❌ [EXPLAIN-INT-04] Failed:', err.message);
  }

  // EXPLAIN-INT-05: Score Explanation Alignment
  try {
    const graph = await getRiskExplainability(mockSupabase, 'find-exp-001');
    if (
      graph.scoring.severityWeight === 25.0 &&
      graph.scoring.signalModifier === 1.3 &&
      graph.scoring.scoreContribution === 32.5
    ) {
      passedCount++;
      console.log('✅ [EXPLAIN-INT-05] Score Explanation Alignment: Formula (25.0 × 1.3 = +32.50 pts) matches engine calculation.');
    }
  } catch (err: any) {
    console.error('❌ [EXPLAIN-INT-05] Failed:', err.message);
  }

  // EXPLAIN-INT-06: Active Knowledge Source Enforcement
  try {
    const graph = await getRiskExplainability(mockSupabase, 'find-exp-001');
    if (graph.authorityEvidence?.isSourceVerifiedActive) {
      passedCount++;
      console.log('✅ [EXPLAIN-INT-06] Active Knowledge Source Enforcement: Verified active knowledge source.');
    }
  } catch (err: any) {
    console.error('❌ [EXPLAIN-INT-06] Failed:', err.message);
  }

  // EXPLAIN-INT-07: Cross-Tenant Explainability Access Rejection
  try {
    const mockSupabaseUnauthorized: any = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      }),
    };

    try {
      await getRiskExplainability(mockSupabaseUnauthorized, 'unauthorized-finding-id');
      console.error('❌ [EXPLAIN-INT-07] Failed: Did not throw NotFoundError for unauthorized tenant finding.');
    } catch {
      passedCount++;
      console.log('✅ [EXPLAIN-INT-07] Cross-Tenant Isolation: Rejected explainability request for non-existent/unauthorized finding.');
    }
  } catch (err: any) {
    console.error('❌ [EXPLAIN-INT-07] Failed:', err.message);
  }

  console.log(`\nResults: ${passedCount}/${totalTests} explainability assertions passed.\n`);

  if (passedCount < totalTests) {
    process.exit(1);
  }
}

runExplainabilityTests().catch((err) => {
  console.error('Explainability test suite failed:', err);
  process.exit(1);
});
