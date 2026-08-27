# LexGuard AI — AI Remediation Assistant Technical Specification

**Phase:** 11  
**Status:** 100% Complete & Verified  
**Author:** Google DeepMind / Antigravity Team  

---

## 1. Subsystem Overview

The **AI Remediation Assistant** provides evidence-grounded suggestions for addressing confirmed or flagged contractual risks. It enforces the fundamental architectural principle: **AI proposes. Human approves.**

Original contract text (`clauses.raw_text`, `documents`, `document_pages`) remains strictly **immutable**. Suggested remediation language is stored separately in the `public.remediations` table and prominently flagged with mandatory disclaimers: **"Draft for human/legal review — Not approved contract language"**.

---

## 2. Data Model & Migration (`supabase/migrations/007_remediations.sql`)

```sql
CREATE TABLE IF NOT EXISTS public.remediations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    finding_id UUID NOT NULL REFERENCES public.findings(id) ON DELETE CASCADE,
    compliance_assessment_id UUID REFERENCES public.compliance_assessments(id) ON DELETE SET NULL,
    review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    remediation_type TEXT NOT NULL CHECK (remediation_type IN (
      'ADD_MISSING_LANGUAGE', 'STRENGTHEN_EXISTING_LANGUAGE', 'CLARIFY_AMBIGUITY',
      'REMOVE_CONFLICT', 'REBALANCE_OBLIGATION', 'LIMIT_EXPOSURE',
      'ADD_PROCEDURAL_CONTROL', 'REVIEW_WITH_COUNSEL'
    )),
    issue_summary TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    suggested_language TEXT,
    rationale TEXT NOT NULL,
    cited_clause_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    cited_authority_chunk_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    confidence NUMERIC(3,2) NOT NULL CHECK (confidence >= 0.00 AND confidence <= 1.00),
    caveats JSONB NOT NULL DEFAULT '[]'::jsonb,
    provider TEXT NOT NULL DEFAULT 'OPENAI',
    model_name TEXT NOT NULL DEFAULT 'gpt-4o',
    prompt_version TEXT NOT NULL DEFAULT 'v1.0.0-remediation',
    analysis_run_id UUID REFERENCES public.analysis_runs(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'REVIEWED', 'ACCEPTED', 'REJECTED', 'NEEDS_REVISION')),
    reviewer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    reviewer_comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 3. Human Control & Review Workflow

```text
Risk Finding
     ↓
AI Suggestion (DRAFT)
     ↓
Human Reviewer Inspection
     ↓
ACCEPTED / REJECTED / NEEDS_REVISION (with Reviewer Comment & Audit Log)
```

---

## 4. Prompt Engineering & Zod Output Schema

System instructions in [`src/lib/ai/prompts/remediation.ts`](file:///e:/Project%201/src/lib/ai/prompts/remediation.ts) enforce context delimiters (`<<<RISK_FINDING>>>`, `<<<CONTRACT_EVIDENCE>>>`, `<<<AUTHORITY_EVIDENCE>>>`) and strict Zod validation (`RemediationOutputSchema` in [`src/lib/ai/schemas/remediation.ts`](file:///e:/Project%201/src/lib/ai/schemas/remediation.ts)).

---

## 5. Verification Matrix Summary

### Functional Test Suite ([`tests/remediation_test.ts`](file:///e:/Project%201/tests/remediation_test.ts)) — **10/10 PASSED**
- `REM-01` Generate Remediation: **PASSED**
- `REM-02` Draft Language Safety Disclaimer: **PASSED**
- `REM-03` Original Contract Immutability: **PASSED**
- `REM-04` Evidence Citation Resolution: **PASSED**
- `REM-05` Human Review Accept: **PASSED**
- `REM-06` Human Review Reject: **PASSED**
- `REM-07` Human Review Needs Revision: **PASSED**
- `REM-08` Historical Remediation Retrieval: **PASSED**
- `REM-09` Versioning & Provenance: **PASSED**
- `REM-10` AI Confidence vs Approval Separation: **PASSED**

### Security & Robustness Suite ([`tests/remediation_security_test.ts`](file:///e:/Project%201/tests/remediation_security_test.ts)) — **5/5 PASSED**
- `REM-SEC-01` Cross-Tenant RLS Isolation: **PASSED**
- `REM-SEC-02` Hallucinated Citation Rejection: **PASSED**
- `REM-SEC-03` Red-Team Prompt Injection Defense: **PASSED**
- `REM-SEC-04` Original Contract Immutability Assertion: **PASSED**
- `REM-SEC-05` Unauthorized Status Update Rejection: **PASSED**
