# LexGuard AI — Evidence & Explainability Engine Technical Specification

**Phase:** 9  
**Status:** 100% Complete & Verified  
**Author:** Google DeepMind / Antigravity Team  

---

## 1. Subsystem Overview

The **Evidence & Explainability Engine** provides complete end-to-end, human-verifiable traceability for every scored risk decision without introducing additional LLM calls or hallucinated explanations.

```text
Risk Finding
    ↓
Risk Signal
    ↓
Compliance Assessment
    ↓
Contract Clause
    ↓
Exact Contract Evidence (stored raw source text)
    ↓
Requirement
    ↓
Authority Evidence (retrieved RAG chunk with RRF score)
    ↓
Authoritative Source (Tier 1 Statutory vs Tier 3 Playbook)
```

---

## 2. Core Architectural Principle

> **NO NEW AI CALL FOR EXPLANATIONS:**  
> Risk explanations are **NEVER** generated from memory or free-form AI outputs. Explanations are assembled deterministically from persisted DB records, verified source text, retrieved RAG authority chunks, and exact risk engine formulas.

---

## 3. Explainability Graph Architecture (`src/lib/db/explainability.ts`)

The service `getRiskExplainability(supabase, findingId)` builds a tenant-isolated graph object containing:
- **Finding Details:** ID, category, signal type, severity, contribution, status.
- **Contract Evidence:** Stable clause ID, page range, section number/title, raw source text, excerpt verification flag.
- **Compliance Assessment:** Coverage status, applicability, evidence coverage, missing elements, uncertainties.
- **Requirement:** Requirement code, title, section reference, authority tier.
- **Authority Evidence:** RAG chunk ID, Tier 1 vs Tier 3 badge, source title, authority, jurisdiction, version, canonical URL, exact retrieved text, RRF score.
- **Scoring Math:** Base severity weight, signal modifier, score contribution, overall risk score, risk band, category score, dominant risk trigger alert.
- **Human Override Audit History:** Original severity, reviewer adjustment, reviewer reason, timestamp.
- **AI Provenance:** Provider, model name, prompt version, confidence rating.

---

## 4. Explainability UI Components (`src/components/explainability/`)

1. **`ExplainabilitySummary` ([`src/components/explainability/explainability-summary.tsx`](file:///e:/Project%201/src/components/explainability/explainability-summary.tsx)):** Executive summary answering 6 core questions:
   - What did LexGuard find?
   - Why was this identified?
   - Supporting authority source?
   - Score calculation rule?
   - Evidence coverage & AI confidence?
   - Can a reviewer verify it? (Yes ➔ direct evidence navigation).
2. **`RiskEvidencePanel` ([`src/components/explainability/risk-evidence-panel.tsx`](file:///e:/Project%201/src/components/explainability/risk-evidence-panel.tsx)):** Professional legal review console featuring side-by-side tabs for Contract Evidence, Authority Source, Scoring Math, and AI Provenance.
3. **`RiskFindingCard` Integration ([`src/components/risk/risk-finding-card.tsx`](file:///e:/Project%201/src/components/risk/risk-finding-card.tsx)):** Direct **"Inspect Evidence Traceability Graph"** modal button on every risk finding card.

---

## 5. Evidence Integrity Verification Summary ([`tests/explainability_test.ts`](file:///e:/Project%201/tests/explainability_test.ts))

- `EXPLAIN-INT-01` Contract Evidence Traceability: **PASSED** (Finding resolved to clause).
- `EXPLAIN-INT-02` Contract Excerpt Verification: **PASSED** (Verified excerpt matches stored raw text).
- `EXPLAIN-INT-03` Authority Excerpt Verification: **PASSED** (Authority chunk excerpt matches retrieved text).
- `EXPLAIN-INT-04` Authority Citation & Tier Resolution: **PASSED** (Tier 1 EUR-Lex GDPR v2016/679 resolved).
- `EXPLAIN-INT-05` Score Explanation Alignment: **PASSED** (Formula 25.0 × 1.3 = +32.50 pts matches engine).
- `EXPLAIN-INT-06` Active Knowledge Source Enforcement: **PASSED** (Verified active knowledge source).
- `EXPLAIN-INT-07` Cross-Tenant Isolation: **PASSED** (Rejected unauthorized tenant access).
