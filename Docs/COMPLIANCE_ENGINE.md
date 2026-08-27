# LexGuard AI — Compliance Analysis Engine Architecture

> **Document Status:** Technical Specification  
> **Phase:** Phase 7 — Requirement Coverage Assessment Subsystem

---

## 1. Overview & Purpose

The Compliance Analysis Engine evaluates extracted contract clauses (Phase 5 Clause Intelligence) against configured compliance requirements (Phase 6 Knowledge Base) using:
1. Two-Stage Applicability Logic (Deterministic ➔ AI Contextual)
2. Candidate Clause Narrowing (Phase 5 Category Classification)
3. Hybrid RAG Evidence Retrieval (`retrieveRelevantKnowledge` Top-5 RAG Chunks)
4. Application-Level Hard Absence Safeguards & Citation Verification
5. Structured LLM Output Validation (`gpt-4o` + Zod Output Schema)
6. Dedicated DB Persistence (`public.compliance_assessments`)

The engine outputs **Requirement Coverage Assessments**. It evaluates available contractual evidence against specific requirements. It contains **ZERO overall contract risk scores**, **ZERO risk heatmaps**, **ZERO severity aggregation**, **ZERO remediation drafting**, and **ZERO report generation**.

---

## 2. Requirement Coverage Terminology & Legal Safety

- **System Role:** AI-assisted legal document review decision-support system.
- **Formally Named Concept:** Requirement Coverage Assessment.
- **Allowed Statuses:**
  - `SATISFIED`: Contractual evidence adequately addresses the requirement.
  - `PARTIALLY_SATISFIED`: Required elements are partially present; some elements are missing or unclear.
  - `NOT_SATISFIED`: Contractual evidence conflicts with or fails to address the requirement. (Explicitly NOT an "illegal contract" claim).
  - `NOT_APPLICABLE`: Requirement does not apply based on contract type or jurisdiction context.
  - `INSUFFICIENT_EVIDENCE`: Available evidence is incomplete, absent, or contradictory.
- **Legal Phrasing Rule:** Decision-support phrasing is used throughout: *"Available contract evidence does not demonstrate satisfaction of the configured requirement."*

---

## 3. Two-Stage Applicability Architecture

```text
Requirement + Review Context
             |
             v
+--------------------------+
| Stage 1: Deterministic   | (Checks Jurisdiction, Profile, Contract Type)
+------------+-------------+
             |
             |---> Incompatible ➔ NOT_APPLICABLE (Immediate, zero LLM calls)
             |
             v (If APPLICABLE)
+--------------------------+
| Stage 2: AI Contextual   | (Evaluates document text for target processing scope)
+--------------------------+
```

---

## 4. Hard Absence Invariant & Application-Level Evidence Validator

```typescript
// If zero valid contract clauses exist or evidence coverage is NONE, system MUST NOT allow SATISFIED or NOT_SATISFIED
if (effectiveCoverage === 'NONE' || verifiedContractEvidence.length === 0) {
  if (effectiveStatus === 'SATISFIED' || effectiveStatus === 'NOT_SATISFIED' || effectiveStatus === 'PARTIALLY_SATISFIED') {
    effectiveStatus = 'INSUFFICIENT_EVIDENCE';
  }
}
```

Every cited contract clause and RAG authority chunk is programmatically verified against database records and exact raw text excerpts before persistence. Unverifiable citations are stripped.

---

## 5. Database Schema (`public.compliance_assessments`)

```sql
CREATE TABLE public.compliance_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    requirement_id UUID NOT NULL REFERENCES public.compliance_requirements(id),
    analysis_run_id UUID REFERENCES public.analysis_runs(id),
    status TEXT NOT NULL CHECK (status IN ('SATISFIED', 'PARTIALLY_SATISFIED', 'NOT_SATISFIED', 'NOT_APPLICABLE', 'INSUFFICIENT_EVIDENCE')),
    applicability TEXT NOT NULL DEFAULT 'APPLICABLE' CHECK (applicability IN ('APPLICABLE', 'NOT_APPLICABLE', 'INSUFFICIENT_CONTEXT')),
    evidence_coverage TEXT NOT NULL DEFAULT 'NONE' CHECK (evidence_coverage IN ('FULL', 'PARTIAL', 'NONE', 'CONFLICTING')),
    confidence NUMERIC(3,2) NOT NULL CHECK (confidence >= 0.00 AND confidence <= 1.00),
    rationale TEXT NOT NULL,
    contract_evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    authority_evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    missing_elements JSONB NOT NULL DEFAULT '[]'::jsonb,
    uncertainties JSONB NOT NULL DEFAULT '[]'::jsonb,
    human_status TEXT NOT NULL DEFAULT 'UNREVIEWED' CHECK (human_status IN ('UNREVIEWED', 'CONFIRMED', 'DISMISSED', 'FLAGGED')),
    reviewer_comment TEXT,
    reviewer_id UUID REFERENCES public.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```
