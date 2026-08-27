# LexGuard AI — Human Review & Decision Workflow Technical Specification

**Phase:** 10  
**Status:** 100% Complete & Verified  
**Author:** Google DeepMind / Antigravity Team  

---

## 1. Subsystem Overview

The **Human Review & Decision Workflow** enforces the core architectural principle: **AI recommends. Human reviewer decides.** It provides authorized human reviewers with a complete legal decision console to inspect AI compliance assessments and risk findings, record decisions (`CONFIRM`, `DISMISS`, `FLAG`, `EDIT_SEVERITY`), provide mandatory override reasons, track reviewer progress, and complete or reopen reviews.

---

## 2. Review Workflow & State Machine

```text
ANALYSIS COMPLETE
      ↓
PENDING HUMAN REVIEW (IN_PROGRESS)
      ↓
REVIEW COMPLETE (COMPLETED — Locked & Read-Only)
      ↓ (Admin Reopen with Audit Reason)
REOPENED (IN_PROGRESS)
```

- **Read-Only Lock:** Completed reviews (`status === 'COMPLETED'`) reject any attempt to modify findings, assessments, or severity ratings.
- **Admin Reopening:** Authorized administrators can transition a completed review to `REOPENED` by providing a mandatory justification, recording a `REOPEN_REVIEW` audit log without mutating history.

---

## 3. Human Decision States

- **Compliance Assessments:** `UNREVIEWED`, `CONFIRMED`, `DISMISSED`, `FLAGGED`
- **Risk Findings:** `UNREVIEWED`, `CONFIRMED`, `DISMISSED`, `OVERRIDDEN`, `FLAGGED`

---

## 4. Immutable Append-Only Audit Trail (`public.reviewer_actions`)

Migration [`006_human_review_workflow.sql`](file:///e:/Project%201/supabase/migrations/006_human_review_workflow.sql) enhanced `public.reviewer_actions` to log:
- `review_id` (UUID REFERENCES `reviews(id)`)
- `finding_id` (UUID REFERENCES `findings(id)`)
- `compliance_assessment_id` (UUID REFERENCES `compliance_assessments(id)`)
- `organization_id` (UUID REFERENCES `organizations(id)`)
- `user_id` (Derived from authenticated session — never browser-supplied)
- `action` (`CONFIRM`, `DISMISS`, `EDIT_SEVERITY`, `ADD_COMMENT`, `ESCALATE`, `REQUEST_REMEDIATION`, `FLAG`, `COMPLETE_REVIEW`, `REOPEN_REVIEW`)
- `previous_status`, `new_status`, `previous_severity`, `new_severity`, `reviewer_comment`, `created_at`

---

## 5. Review Completion Integrity & Criteria

A review **CANNOT** be completed if required Critical or High risk findings remain unreviewed (`isSatisfiedForCompletion === false`). Server-side validation enforces this constraint before transitioning status to `COMPLETED`.

$$\text{reviewedCount} = \text{CONFIRMED} + \text{DISMISSED} + \text{OVERRIDDEN}$$
$$\text{overallProgressPercentage} = \frac{\text{reviewedCount}}{\text{totalItems}} \times 100$$

---

## 6. Score Reconciliation After Override

When a reviewer overrides finding severity (e.g. `HIGH` ➔ `MEDIUM`):
1. Original severity (`HIGH`) and score contribution (`+19.50 pts`) are preserved in audit history.
2. New severity (`MEDIUM`) and score contribution (`+10.40 pts`) are updated.
3. The deterministic risk engine (`calculateRiskScore`) recalculates the review's overall risk score cleanly.

---

## 7. Verification Summary ([`tests/human_review_test.ts`](file:///e:/Project%201/tests/human_review_test.ts)) — **12/12 PASSED**

- `REVIEW-01` Confirm Compliance Assessment: **PASSED**
- `REVIEW-02` Dismiss Compliance Assessment: **PASSED**
- `REVIEW-03` Flag Compliance Assessment: **PASSED**
- `REVIEW-04` Risk Severity Override: **PASSED**
- `REVIEW-05` Preserve Original Severity Audit: **PASSED**
- `REVIEW-06` Cross-Tenant Isolation: **PASSED**
- `REVIEW-07` Locked Review Protection: **PASSED** (Rejected edit on `COMPLETED` review)
- `REVIEW-08` Admin Review Reopen: **PASSED** (Transitioned `COMPLETED` ➔ `REOPENED`)
- `REVIEW-09` Completion Guard: **PASSED** (Blocked completion with 1 unreviewed `CRITICAL` finding)
- `REVIEW-10` Immutable Audit Log: **PASSED**
- `REVIEW-11` Deterministic Progress Percentage: **PASSED**
- `REVIEW-12` Deterministic Score Reconciliation: **PASSED** (Recalculated score from 19.5 ➔ 10.4)
