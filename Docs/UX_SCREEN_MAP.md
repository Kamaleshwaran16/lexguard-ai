# LexGuard AI — User Experience & Screen Mapping Specification

> **Document Status:** Implementation-Ready UX & UI Specification  
> **Source PRD:** `Docs/LexGuard_AI_Product_Requirements_Document.docx` (v1.0)  
> **Design Framework:** Next.js App Router + Tailwind CSS + shadcn/ui (Dark Mode First, High Contrast)

---

## 1. UX Design Architecture & Screen Flow

```
                      +-------------------+
                      |   1. Login Screen |
                      +---------+---------+
                                | Authenticated
                                v
                      +-------------------+
                      |  2. Dashboard UI  |<-----------------------+
                      +----+---------+----+                        |
                           |         |                             |
             +-------------+         +-------------+               |
             | Create Review                       | Select Existing
             v                                     v
+------------------------+             +------------------------+
| 3. New Review & Upload |             | 7. Risk Dashboard      |
+------------+-----------+             +-----------+------------+
             | File Selected                       | View Issue
             v                                     v
+------------------------+             +------------------------+
| 4. Review Config Modal |             | 8. Findings List       |
+------------+-----------+             +-----------+------------+
             | Start Analysis                      | Select Finding
             v                                     v
+------------------------+             +------------------------+
| 5. Processing Monitor  |             | 9. Finding Detail &    |
+------------+-----------+             |    Evidence Viewer     |
             | Completed               +-----------+------------+
             v                                     | Override / Action
+------------------------+                         v
| 6. Risk Summary Banner |------------>+------------------------+
+------------------------+             | 10. Reviewer Decision  |
                                       +-----------+------------+
                                                   | Export
                                                   v
                                       +------------------------+
                                       | 11. Report Preview &   |
                                       |     Export Workspace   |
                                       +------------------------+
```

---

## 2. Screen Specifications

### 2.1 Screen SCR-01: Login & Authentication
* **Purpose:** User authentication, tenant context binding, and secure session creation.
* **User Role:** All (`LEGAL_REVIEWER`, `PROCUREMENT_MANAGER`, `ADMIN`).
* **Inputs:** Email, Password / OAuth SSO trigger.
* **Outputs:** Encrypted HTTP-Only session token, redirect to Dashboard.
* **Components:** Brand logo, email/password form, SSO button, persistent disclaimer footer ("AI-assisted document analysis system").
* **API Dependencies:** `POST /api/auth/login`.
* **Navigation:** Redirects to `/dashboard` on success.
* **Empty State:** Blank email/password fields with focus.
* **Loading State:** Disabled submit button with spinner.
* **Error State:** Red toast notification: `"Invalid credentials"`.
* **Security:** Rate limited (5 attempts / min); HTTPS only.

---

### 2.2 Screen SCR-02: Executive Dashboard (`/dashboard`)
* **Purpose:** High-level summary of active reviews, risk distribution across portfolio, and recent activity.
* **User Role:** All roles.
* **Inputs:** Search query, status filter dropdown (`ALL`, `IN_REVIEW`, `COMPLETED`).
* **Outputs:** Review cards with risk score badges, metrics summary (Total Reviews, High Risk Count, Pending Overrides).
* **Components:** Metrics grid, `Start New Review` primary button, recent reviews table, activity feed.
* **API Dependencies:** `GET /api/reviews`, `GET /api/metrics/summary`.
* **Navigation:** Click review card -> `/reviews/[id]`; Click "New Review" -> `/reviews/new`.
* **Empty State:** "No document reviews found. Click 'Start New Review' to analyze a contract."
* **Loading State:** Skeleton loader cards for metrics and table rows.
* **Error State:** Alert banner: `"Failed to load dashboard metrics. Retrying..."`.
* **Security:** Data filtered strictly by user's `organization_id`.

---

### 2.3 Screen SCR-03: New Review & Document Upload (`/reviews/new`)
* **Purpose:** Upload contract file (PDF, DOCX, TXT) and initiate analysis sequence.
* **User Role:** `LEGAL_REVIEWER`, `ADMIN`.
* **Inputs:** Drag-and-drop file dropzone, file input button.
* **Outputs:** Staged document metadata (filename, file size, checksum, page count preview).
* **Components:** Step progress bar, drag-and-drop upload zone, file validation pill, proceed button.
* **API Dependencies:** `POST /api/reviews/upload-stage`.
* **Navigation:** Next -> Screen SCR-04 (Review Configuration).
* **Empty State:** Upload dropzone with SVG icon and prompt: `"Drag & drop PDF, DOCX or TXT (Max 10MB, 50 pages)"`.
* **Loading State:** Progress bar showing client-side file hash computation and upload stream.
* **Error State:** Inline error banner: `"File size exceeds 10MB limit"` or `"Unsupported file type"`.
* **Security:** Client and server-side magic-byte inspection.

---

### 2.4 Screen SCR-04: Review Configuration (`/reviews/new/configure`)
* **Purpose:** Configure target jurisdiction, contract type, and select a versioned review profile.
* **User Role:** `LEGAL_REVIEWER`, `ADMIN`.
* **Inputs:** Jurisdiction dropdown (`US-Delaware`, `EU-GDPR`, `UK`), Contract Type dropdown (`Vendor Agreement`, `NDA`, `DPA`), Review Profile selector.
* **Outputs:** Selected profile summary card displaying required clauses and target risk severity policy.
* **Components:** Configuration form, Profile detail drawer, "Start AI Analysis" button.
* **API Dependencies:** `GET /api/review-profiles`, `POST /api/reviews`.
* **Navigation:** Back -> Upload screen; Submit -> Screen SCR-05 (Processing Monitor).
* **Empty State:** Profile dropdown defaults to "Vendor Agreement - Privacy & Contract Risk v1.0".
* **Loading State:** Disabled form fields while creating review record.
* **Error State:** Alert: `"Selected profile is inactive. Please choose a valid profile."`
* **Security:** Profile selection validated against organization permissions.

---

### 2.5 Screen SCR-05: Pipeline Processing Monitor (`/reviews/[id]/processing`)
* **Purpose:** Real-time visibility into asynchronous document extraction, clause segmentation, RAG retrieval, and AI analysis.
* **User Role:** `LEGAL_REVIEWER`, `PROCUREMENT_MANAGER`.
* **Inputs:** None (Read-only status listener).
* **Outputs:** Step-by-step pipeline status indicator (Extraction -> Segmentation -> Classification -> RAG -> Scoring).
* **Components:** Animated radial / horizontal progress bar, stage logs accordion, latency timer.
* **API Dependencies:** `GET /api/reviews/[id]/status` (SSE / Polling).
* **Navigation:** Auto-redirects to `/reviews/[id]` upon pipeline completion.
* **Empty State:** Progress starting at 0% with label `"Initializing workspace..."`.
* **Loading State:** Active stage pulse indicators.
* **Error State:** Error modal: `"Document parsing failed on page 14. [Retry Button]"`.
* **Security:** Session token validated on SSE stream connection.

---

### 2.6 Screen SCR-06: Risk Dashboard & Findings Matrix (`/reviews/[id]`)
* **Purpose:** Central workspace hub showing overall calculated risk score, severity counts, and prioritized findings.
* **User Role:** All roles.
* **Inputs:** Category filter pills, Severity filter checkboxes, Search bar.
* **Outputs:** Overall risk score gauge (0-100), severity distribution bar chart, filterable findings matrix.
* **Components:** Top header with metadata (Model version, Profile, Jurisdiction), Risk gauge, Findings table with status tags (`NEW`, `CONFIRMED`, `DISMISSED`).
* **API Dependencies:** `GET /api/reviews/[id]`, `GET /api/reviews/[id]/findings`.
* **Navigation:** Click finding row -> opens split-pane viewer (Screen SCR-07).
* **Empty State:** "No findings surfaced for selected filters."
* **Loading State:** Shimmer loading state over metrics gauge and findings list.
* **Error State:** Alert: `"Unable to fetch review results."`
* **Security:** Read-only for non-reviewers; edit actions restricted.

---

### 2.7 Screen SCR-07: Split-Pane Findings & Evidence Viewer (`/reviews/[id]/findings/[findingId]`)
* **Purpose:** Core decision screen displaying contract clause text side-by-side with retrieved compliance evidence.
* **User Role:** `LEGAL_REVIEWER`, `ADMIN`.
* **Inputs:** Tab navigation (`Contract Evidence`, `Knowledge Reference`, `AI Rationale`, `Remediation`).
* **Outputs:** Highlighted contract text snippet with page number, retrieved KB section text, rationale breakdown, decision buttons.
* **Components:** Dual-panel layout (Left: Interactive document preview with auto-scroll to clause; Right: Finding details & action panel).
* **API Dependencies:** `GET /api/findings/[findingId]`, `GET /api/clauses/[clauseId]`.
* **Navigation:** Previous / Next finding hotkeys (`j` / `k`).
* **Empty State:** "Select a finding from the list to inspect evidence."
* **Loading State:** Dual-pane skeleton loaders.
* **Error State:** Toast: `"Clause text excerpt unavailable."`
* **Security:** Signed URL requested for original PDF page rendering.

---

### 2.8 Screen SCR-08: Human Reviewer Decision Modal
* **Purpose:** Capture human reviewer decisions (`CONFIRM`, `DISMISS`, `EDIT_SEVERITY`, `ESCALATE`) with mandatory rationale.
* **User Role:** `LEGAL_REVIEWER`.
* **Inputs:** Action radio buttons, Severity selector override, Comment textarea (Required for dismiss/edit).
* **Outputs:** Updated finding state badge, entry appended to `reviewer_actions` table.
* **Components:** Modal dialog, mandatory comment field, action submit button.
* **API Dependencies:** `PATCH /api/findings/[findingId]`.
* **Navigation:** Closes modal and updates parent findings matrix.
* **Empty State:** Action defaults to `CONFIRM`.
* **Loading State:** Spinner on "Save Decision" button.
* **Error State:** Inline error: `"Comment is required when dismissing a HIGH or CRITICAL finding."`
* **Security:** Logs user ID, timestamp, and previous finding state.

---

### 2.9 Screen SCR-09: Report Preview & Export Workspace (`/reviews/[id]/report`)
* **Purpose:** Preview final executive review report and export to PDF/DOCX.
* **User Role:** `LEGAL_REVIEWER`, `PROCUREMENT_MANAGER`.
* **Inputs:** Included sections checkboxes (Executive Summary, High Risk Items, Full Finding Matrix, Audit Log).
* **Outputs:** Print-ready rendered HTML report with download triggers (`Export PDF`, `Export DOCX`).
* **Components:** PDF print preview pane, export format selector buttons, disclaimer banner.
* **API Dependencies:** `POST /api/reviews/[id]/report`, `GET /api/reports/[id]/download`.
* **Navigation:** Return to Dashboard button.
* **Empty State:** Report preview renders default executive layout.
* **Loading State:** "Generating PDF artifact..." loading overlay.
* **Error State:** Banner: `"Report generation failed. Please try again."`
* **Security:** Generated reports contain frozen audit snapshot and disclaimers.

---

### 2.10 Screen SCR-10: Knowledge Base Administration (`/admin/knowledge-sources`)
* **Purpose:** Manage approved compliance knowledge sources, view versions, and ingest new playbooks.
* **User Role:** `ADMIN`.
* **Inputs:** Source title, authority, jurisdiction, file upload (`.pdf`/`.txt`), effective date.
* **Outputs:** Knowledge source list showing status (`ACTIVE`/`DEPRECATED`), chunk count, and embedding status.
* **Components:** Ingestion modal, active sources table, chunk search inspector.
* **API Dependencies:** `GET /api/knowledge/sources`, `POST /api/knowledge/sources`.
* **Navigation:** Accessible from Admin sidebar menu.
* **Empty State:** Table displays pre-populated default compliance sources (GDPR, Standard Procurement Playbook).
* **Loading State:** Upload & embedding progress bar.
* **Error State:** Toast: `"Failed to re-index vector embeddings."`
* **Security:** Admin-only access guard.
