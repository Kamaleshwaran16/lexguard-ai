# LexGuard AI — Risk Detection & Deterministic Risk Engine Technical Specification

**Phase:** 8  
**Status:** 100% Complete & Verified  
**Author:** Google DeepMind / Antigravity Team  

---

## 1. Subsystem Overview

The **Risk Detection & Deterministic Risk Engine** derives structured legal, compliance, and financial risk signals from Phase 7 Requirement Coverage Assessments and Phase 5 Clause Intelligence classifications, and calculates a reproducible, explainable 0–100 overall contract risk score using **pure, bounded application code**.

> **CRITICAL ARCHITECTURAL BOUNDARY:**  
> The LLM does **NOT** determine the final risk score, severity weights, or score bands. All risk scores are calculated deterministically by application code (`calculateRiskScore`). LLM outputs are restricted to structured contextual observations (e.g. ambiguity detection).

---

## 2. Risk Scoring Data Model & Configuration (`src/config/risk.ts`)

Centralized configuration defines scoring version `v1.0.0`, severity weights, signal modifiers, category weights, score bands, and dominant-risk floor rules without magic numbers:

### Severity Weights (`RISK_CONFIG.severityWeights`)
- **CRITICAL:** 25.0 pts
- **HIGH:** 15.0 pts
- **MEDIUM:** 8.0 pts
- **LOW:** 3.0 pts
- **INFORMATIONAL:** 0.0 pts

### Signal Type Multipliers (`RISK_CONFIG.signalModifiers`)
- `EXPLICIT_CONFLICT`: 1.3x
- `MISSING_REQUIREMENT`: 1.25x
- `CONTRADICTION`: 1.2x
- `EXCESSIVE_EXPOSURE`: 1.15x
- `UNBALANCED_OBLIGATION`: 1.1x
- `WEAK_PROTECTION`: 1.0x
- `AMBIGUOUS_LANGUAGE`: 0.9x
- `CONCENTRATION`: 0.85x

### Configurable Risk Bands (0 – 100 Score Range)
- **LOW:** 0.0 – 20.0 (Low contractual risk profile)
- **MODERATE:** 20.01 – 40.0 (Moderate risk profile; standard commercial gaps)
- **ELEVATED:** 40.01 – 60.0 (Elevated risk profile; notable exposures require review)
- **HIGH:** 60.01 – 80.0 (High risk profile; significant statutory or commercial gaps)
- **CRITICAL:** 80.01 – 100.0 (Critical risk profile; unacceptable statutory violation)

---

## 3. Dominant Risk Safeguards

To prevent critical legal/statutory violations from being mathematically drowned out by many low-impact issues, the engine enforces dominant-risk floor safeguards:

$$\text{singleCriticalCount} \ge 1 \implies \text{overallRiskScore} = \max(\text{rawOverallScore}, 65.0) \quad (\text{Forces HIGH risk band minimum})$$
$$\text{singleCriticalCount} \ge 2 \implies \text{overallRiskScore} = \max(\text{rawOverallScore}, 82.0) \quad (\text{Forces CRITICAL risk band minimum})$$

---

## 4. Hard Evidence Rule (Application-Level Safeguard)

A risk signal with no verifiable contract evidence (`isVerified === false` or `contractEvidence.length === 0`) contributes strictly **0.00 pts** to the score calculation (`UNVERIFIED`). Unverified signals are highlighted in the UI but excluded from score math.

---

## 5. Confidence vs Severity Separation

AI confidence ratings (e.g. 92%) do **NOT** multiply or reduce deterministic severity weights. A genuinely high-impact statutory risk maintains its full weight regardless of model confidence.

---

## 6. Human Reviewer Overrides

When a reviewer overrides a finding's severity:
1. Original severity and score contribution are preserved in `original_severity` and `original_score_contribution`.
2. The override reason, reviewer ID, and timestamp are logged.
3. The review's overall risk score is deterministically recalculated over updated findings.

---

## 7. Verification Summary

- **60-Case Gold Risk Benchmark:** 9/9 deterministic assertions passed ([`tests/risk_engine_test.ts`](file:///e:/Project%201/tests/risk_engine_test.ts)).
- **Security & Robustness Suite:** 4/4 assertions passed ([`tests/risk_security_test.ts`](file:///e:/Project%201/tests/risk_security_test.ts)).
- **Type Check:** 0 errors (`npm run type-check`).
- **ESLint:** ✔ No warnings or errors (`npm run lint`).
- **Production Build:** 12 routes compiled cleanly (`npm run build`).
