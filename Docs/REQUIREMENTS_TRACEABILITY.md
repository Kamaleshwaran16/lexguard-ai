# Requirements Traceability Matrix — LexGuard AI

> **Document Status:** Implementation-Ready Blueprint  
> **Source PRD:** `Docs/LexGuard_AI_Product_Requirements_Document.docx` (v1.0)  
> **Note on IDs:** Official PRD IDs are preserved (`FR-001` through `FR-020`). Additional granular engineering requirements use explicit internal IDs prefixed with `LEX-` (e.g., `LEX-NFR-001`, `LEX-AI-001`, `LEX-SEC-001`).

---

## 1. Functional Requirements (PRD FR Series)

| Requirement ID | PRD Requirement | Module | Planned Implementation | Priority | Status |
| -------------- | --------------- | ------ | ---------------------- | -------- | ------ |
| **FR-001** | Review creation — System shall allow a user to create a uniquely identified document review. | Application Shell / Review Manager | API `POST /api/reviews` generating UUID `review_id` with metadata binding (`profile_id`, `jurisdiction`, `contract_type`, `user_id`, `organization_id`). | High (P0) | Planned |
| **FR-002** | File upload — System shall accept PDF, DOCX and TXT within configured size/page limits. | Document Intelligence | Drag-and-drop upload UI + `POST /api/reviews/:id/documents` accepting `.pdf`, `.docx`, `.txt` up to 10MB / 50 pages. | High (P0) | Planned |
| **FR-003** | File validation — System shall validate file type, size, parseability and security constraints before processing. | Document Intelligence / Security | Server-side MIME validation, magic-byte inspection, file-size check, sanitization, and parseability check prior to persistence. | High (P0) | Planned |
| **FR-004** | Text extraction — System shall extract page-aware text and preserve document location metadata. | Document Intelligence | Parser module using `pdf-parse` / `pdfjs` for PDF and `mammoth` / `docx` parser for DOCX, retaining page numbers, line offsets, and positions. | High (P0) | Planned |
| **FR-005** | Structure detection — System shall identify sections, headings, paragraphs and candidate clauses. | Document Intelligence | Rule-assisted heuristic + Regex pattern matcher identifying headings, numbered sections (e.g. `1.1`, `Section 4`), paragraphs, and candidate boundaries. | High (P0) | Planned |
| **FR-006** | Clause segmentation — System shall create stable clause IDs that downstream components can reference. | Document Intelligence | Segmenter creating deterministic IDs (`CLAUSE-{doc_id}-{index}`) with page range, paragraph bounds, and clean raw text. | High (P0) | Planned |
| **FR-007** | Clause classification — System shall classify clauses into configured categories and return confidence. | Clause Intelligence | LLM clause classifier using Zod schema validation targeting 22 core taxonomy categories with confidence scores (0.00-1.00). | High (P0) | Planned |
| **FR-008** | Issue detection — System shall detect configured issue types including missing, weak, ambiguous, conflicting and potentially non-compliant clauses. | Risk Detection | AI Risk Detection prompt enforcing 7 issue types (`missing_clause`, `weak_clause`, `ambiguous_clause`, `conflict`, `exposure`, `compliance_gap`, `unusual_provision`). | High (P0) | Planned |
| **FR-009** | Knowledge retrieval — System shall retrieve relevant knowledge-base material using hybrid search. | Compliance RAG | PostgreSQL `pgvector` dense vector search combined with `tsvector` BM25 lexical search, reranked by relevance score. | High (P0) | Planned |
| **FR-010** | Structured findings — System shall return findings in a validated schema. | AI Orchestration / Risk Detection | Zod schema enforcer intercepting LLM responses, validating strict typed JSON (`findingId`, `severity`, `confidence`, `rationale`, `recommendation`). | High (P0) | Planned |
| **FR-011** | Evidence linking — Every material finding shall link to one or more document clause/page references. | Risk & Evidence Engine | Finding-Evidence graph mapping every `finding_id` to exact `clause_id`, `page_number`, and `text_excerpt`. Findings without evidence are rejected. | High (P0) | Planned |
| **FR-012** | Reference linking — Compliance-related findings shall include knowledge-source references when applicable. | Risk & Evidence Engine | Mapping engine linking findings to `knowledge_source_id`, `chunk_id`, `authority`, `version`, and `section_reference`. | High (P0) | Planned |
| **FR-013** | Risk scoring — System shall calculate risk prioritization using documented deterministic rules. | Deterministic Risk Engine | Pure application scoring function: $Score = f(Severity, CategoryWeight, RequirementMandatory, EvidenceConfidence, CompensatingControl)$, strictly outside LLM. | High (P0) | Planned |
| **FR-014** | Human review — Reviewer shall be able to confirm, dismiss, edit, add comments and escalate findings. | Human Review Workspace | Interactive workspace allowing decisions: `CONFIRMED`, `DISMISSED`, `EDITED`, `ESCALATED`, `REMEDIATION_REQUIRED` with mandatory audit rationale. | High (P0) | Planned |
| **FR-015** | Audit logging — System shall record material reviewer actions and analysis metadata. | Core / Compliance | `reviewer_actions` table tracking user ID, action, previous state, new state, comment, timestamp, and analysis run metadata. | High (P0) | Planned |
| **FR-016** | Report generation — System shall generate a structured review report. | Reporting & Analytics | Report generator rendering executive summary, severity matrix, evidence-linked findings, human decisions, and disclaimers to PDF/DOCX. | High (P0) | Planned |
| **FR-017** | Review profiles — System shall support configurable review profiles. | Core / Profiles | JSON-driven `review_profiles` table defining target jurisdiction, contract type, required clauses, risk severity policy, and active KB version. | High (P0) | Planned |
| **FR-018** | Version metadata — System shall record model, prompt, knowledge-base and profile versions used for analysis. | AI Orchestration / Audit | `analysis_runs` table binding `model_name`, `prompt_version`, `kb_version`, `profile_version`, and execution timestamp to every review. | High (P0) | Planned |
| **FR-019** | Deletion — User shall be able to delete review data according to retention policy. | Security & Privacy | `DELETE /api/reviews/:id` cascade removing document binaries, page text, clauses, findings, and temporary storage per retention rules. | Medium (P1) | Planned |
| **FR-020** | Access control — System shall prevent access to documents and findings belonging to other users/tenants. | Security & Auth | Row-Level Security (RLS) in PostgreSQL and tenant middleware validating `organization_id` on every API route and storage query. | High (P0) | Planned |

---

## 2. Non-Functional & Architecture Requirements (LEX-NFR Series)

| Requirement ID | PRD Requirement / Description | Module | Planned Implementation | Priority | Status |
| -------------- | ----------------------------- | ------ | ---------------------- | -------- | ------ |
| **LEX-NFR-001** | Processing Time — End-to-end analysis completes within 2–5 minutes for standard prototype document (up to 30 pages). | Architecture / Job Queue | Asynchronous background processing pipeline with SSE/WebSocket progress updates to prevent HTTP gateway timeouts. | High (P0) | Planned |
| **LEX-NFR-002** | Evidence Traceability — 100% of material findings must contain valid clause evidence. | Risk & Evidence Engine | Strict assertion in pipeline: dropped if `contractEvidence` list is empty or invalid. | High (P0) | Planned |
| **LEX-NFR-003** | Structured AI Reliability — Valid JSON output rate $\ge 95\%$ after retry/fallback. | AI Orchestration | Zod schema validation with automatic repair prompt (max 2 retries) and deterministic fallback defaults. | High (P0) | Planned |
| **LEX-NFR-004** | Security Isolation — Zero cross-tenant data access incidents. | Security & Privacy | Supabase RLS policies + JWT organization claim checks on all database calls. | High (P0) | Planned |
| **LEX-NFR-005** | Maintainability — Independent versioning of prompts, schemas, and review rules. | Backend Core | Decoupled configuration repository with isolated prompt templates (`prompts/v1/`), Zod schemas, and profile JSONs. | High (P0) | Planned |
| **LEX-NFR-006** | Observability — Comprehensive logging of stage timestamps, AI token usage, retrieval latency, and error states. | Logging & Telemetry | Structured JSON logger recording execution timing, token counts, model latency, and cost estimates per `analysis_run`. | Medium (P1) | Planned |
| **LEX-NFR-007** | Accessibility — Keyboard accessible controls, high contrast, non-color-only state indicators. | UI / Frontend | WCAG 2.1 AA compliant UI using shadcn/ui primitives, ARIA labels, and keyboard shortcut navigation. | Medium (P1) | Planned |

---

## 3. AI & RAG Requirements (LEX-AI Series)

| Requirement ID | PRD Requirement / Description | Module | Planned Implementation | Priority | Status |
| -------------- | ----------------------------- | ------ | ---------------------- | -------- | ------ |
| **LEX-AI-001** | LLM Provider Abstraction — Decouple application logic from specific LLM vendors. | AI Orchestration | Interface `LLMProvider` supporting OpenAI, Anthropic, or Google GenAI adapters configured via environment variables. | High (P0) | Planned |
| **LEX-AI-002** | Prompt Injection Defense — Prevent malicious contract text from manipulating system instructions. | AI Security | Strict prompt isolation demarcating contract text inside `<untrusted_document_content>` tags with explicit system instructions to ignore embedded directives. | High (P0) | Planned |
| **LEX-AI-003** | Hybrid Retrieval — Combine semantic vector search with lexical search. | RAG Pipeline | Reciprocal Rank Fusion (RRF) combining `pgvector` cosine similarity and PostgreSQL `tsvector` full-text search. | High (P0) | Planned |
| **LEX-AI-004** | Deterministic Risk Scoring — Score calculation strictly separated from LLM generation. | Deterministic Risk Engine | Weighted scoring algorithm taking AI issue severity, category importance, and requirement status as inputs. | High (P0) | Planned |
| **LEX-AI-005** | Knowledge Source Provenance — Retrieve only active, version-controlled knowledge sources. | Compliance RAG | Filter query: `status = 'ACTIVE'` AND `jurisdiction = profile.jurisdiction` AND `effective_date <= NOW()`. | High (P0) | Planned |
| **LEX-AI-006** | Remediation Drafting Assistance — Generate optional clause revisions labeled clearly as AI drafts. | Human Review Workspace | LLM remediation generator producing diff suggestions, clearly tagged `[AI-Suggested Revision - Requires Human Approval]`. | Medium (P1) | Planned |

---

## 4. Security & Privacy Requirements (LEX-SEC Series)

| Requirement ID | PRD Requirement / Description | Module | Planned Implementation | Priority | Status |
| -------------- | ----------------------------- | ------ | ---------------------- | -------- | ------ |
| **LEX-SEC-001** | Server-Side API Keys — Keep AI provider keys out of browser bundles. | Security | Next.js API Routes / Server Actions performing all external AI requests server-side. | High (P0) | Planned |
| **LEX-SEC-002** | Private Document Storage — Prevent public access to uploaded contracts. | Document Storage | Private Supabase Storage bucket with signed short-lived access URLs (15 min expiry). | High (P0) | Planned |
| **LEX-SEC-003** | Audit Trail — Log all human overrides and decision actions. | Audit Engine | Immutable `reviewer_actions` table logging user ID, timestamp, target finding ID, action, and rationale. | High (P0) | Planned |
| **LEX-SEC-004** | Disclaimers & positioning — UI must disclaim legal representation and advice. | Frontend / Reporting | Persistent banner and report footers explicitly stating "AI-assisted review tool — Not legal advice". | High (P0) | Planned |

---

## 5. AICL Evidence Mapping (LEX-AICL Series)

| Requirement ID | PRD Requirement / Description | Module | Planned Implementation | Priority | Status |
| -------------- | ----------------------------- | ------ | ---------------------- | -------- | ------ |
| **LEX-AICL-001**| Capture Architecture Diagram | Docs / Submission | Clean ASCII and SVG architecture diagrams reflecting system data flow. | High (P0) | Planned |
| **LEX-AICL-002**| Capture Gold Dataset Evaluation | Testing | Benchmark report containing Precision, Recall, F1 for clause classification and issue detection. | High (P0) | Planned |
| **LEX-AICL-003**| Capture Red-Team Security Results | Testing | Log of 10 security red-team test cases (prompt injection, multi-tenant isolation, bad schemas). | High (P0) | Planned |
