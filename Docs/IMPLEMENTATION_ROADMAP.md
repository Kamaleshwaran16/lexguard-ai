# LexGuard AI — Implementation Roadmap (Phases 0–15)

> **Document Status:** Implementation Roadmap & Execution Plan  
> **Source PRD:** `Docs/LexGuard_AI_Product_Requirements_Document.docx` (v1.0)  
> **Rule:** Every phase is independently testable and must update `PROJECT_CHANGELOG.md` and `CURRENT_STATUS.md` upon completion.

---

## Roadmap Overview

```
Phase 0: Foundation --------> Phase 1: App Shell -------> Phase 2: DB & Auth -------> Phase 3: Doc Ingestion
                                                                                           |
Phase 7: RAG Pipeline <----- Phase 6: KB System <------- Phase 5: Clause Intel <---- Phase 4: Doc Intel
  |
  v
Phase 8: AI Risk Analysis --> Phase 9: Deterministic Engine --> Phase 10: Human Review --> Phase 11: Reporting
                                                                                           |
Phase 15: AICL Evidence <---- Phase 14: Deployment <------------ Phase 13: Testing <----- Phase 12: Security
```

---

## Phase Breakdown

### Phase 0 — Project Foundation
* **Objective:** Establish repository structure, TypeScript configuration, linting, environment configuration, and core type definitions.
* **Features:** Package management, environment validation schema (`env.mjs`), project folder tree.
* **Files Expected:** `package.json`, `tsconfig.json`, `.env.example`, `src/types/index.ts`, `src/lib/env.ts`.
* **Dependencies:** None.
* **Inputs:** Configuration files.
* **Outputs:** Clean compiling boilerplate repository.
* **Tests:** `npm run build`, `npm run type-check`.
* **Definition of Done:** Project compiles cleanly with zero TypeScript errors.
* **Risks:** Misconfigured toolchain.

---

### Phase 1 — Application Shell & UI Design System
* **Objective:** Build responsive UI shell, navigation layout, theme provider, and core shadcn/ui components.
* **Features:** Sidebar navigation, executive header, dark mode toggle, notification toasts, layout container.
* **Files Expected:** `src/app/layout.tsx`, `src/app/page.tsx`, `src/components/ui/*`, `src/components/navigation/*`.
* **Dependencies:** Phase 0.
* **Inputs:** Design system tokens, layout wireframes.
* **Outputs:** Interactive UI prototype running in browser.
* **Tests:** Visual inspection, component rendering tests.
* **Definition of Done:** UI navigation works seamlessly across all planned route stubs.
* **Risks:** Component styling inconsistencies.

---

### Phase 2 — Database Schema & Authentication Subsystem
* **Objective:** Set up Supabase PostgreSQL database, apply migration scripts, configure RLS policies, and stub auth middleware.
* **Features:** 17 SQL migrations, RLS policies, user session context provider, API route auth middleware.
* **Files Expected:** `supabase/migrations/001_initial_schema.sql`, `src/lib/supabase/*`, `src/middleware.ts`.
* **Dependencies:** Phase 0, Phase 1.
* **Inputs:** Database Design Specification (`docs/DATABASE_DESIGN.md`).
* **Outputs:** Provisioned database schema with working RLS policies.
* **Tests:** Integration tests verifying table structures and tenant isolation RLS (`TC-INT-03`).
* **Definition of Done:** Migration applies cleanly on fresh PostgreSQL instance.
* **Risks:** Flawed SQL foreign key cascades.

---

### Phase 3 — Document Ingestion & Storage Subsystem
* **Objective:** Implement secure multi-format document upload (PDF, DOCX, TXT) with private storage persistence.
* **Features:** File upload dropzone, magic-byte inspection, file size/page bounds check, private storage upload.
* **Files Expected:** `src/app/api/reviews/[id]/documents/route.ts`, `src/lib/storage.ts`, `src/components/upload/*`.
* **Dependencies:** Phase 2.
* **Inputs:** Multipart binary file streams.
* **Outputs:** `documents` database record and stored object binary.
* **Tests:** Unit tests (`TC-UNIT-02`), File limit test (`TC-INT-02`).
* **Definition of Done:** Valid 10MB PDF uploads to private storage bucket and creates DB record.
* **Risks:** Storage connection timeouts.

---

### Phase 4 — Document Intelligence & Structural Parsing
* **Objective:** Convert ingested raw contract files into page-aware text, sections, and paragraphs.
* **Features:** PDF extraction (`pdf-parse`), DOCX extraction (`mammoth`), section heading regex matcher.
* **Files Expected:** `src/lib/parser/pdf.ts`, `src/lib/parser/docx.ts`, `src/lib/parser/sections.ts`.
* **Dependencies:** Phase 3.
* **Inputs:** Saved document binary.
* **Outputs:** Populated `document_pages` and `document_sections` database records.
* **Tests:** Document parsing accuracy test against sample contract (`TC-01`).
* **Definition of Done:** Parsed text retains original page numbers and section headings.
* **Risks:** Complex PDF layout parsing errors.

---

### Phase 5 — Clause Intelligence & Classification Subsystem
* **Objective:** Segment document sections into atomic clauses and classify them across 22 legal categories using LLM provider.
* **Features:** Clause segmenter, stable clause ID generator, LLM provider abstraction, Zod schema classifier.
* **Files Expected:** `src/lib/ai/provider.ts`, `src/lib/ai/openai.ts`, `src/lib/ai/classifier.ts`, `src/types/clause.ts`.
* **Dependencies:** Phase 4.
* **Inputs:** `document_sections` text.
* **Outputs:** Populated `clauses` database records with category labels and confidence.
* **Tests:** Clause classifier unit tests (`TC-UNIT-03`).
* **Definition of Done:** 100% of candidate clauses segmented with stable IDs and classified.
* **Risks:** High LLM API latency during batch classification.

---

### Phase 6 — Compliance Knowledge Base Management
* **Objective:** Implement knowledge source ingestion pipeline, chunking engine, and embedding generator.
* **Features:** Admin ingestion UI, text chunker (300-500 words), OpenAI embedding generator (`text-embedding-3-small`).
* **Files Expected:** `src/app/api/knowledge/sources/route.ts`, `src/lib/ai/embeddings.ts`, `src/lib/kb/ingest.ts`.
* **Dependencies:** Phase 2.
* **Inputs:** Compliance guidelines (GDPR, standard procurement playbooks).
* **Outputs:** `knowledge_sources` and `knowledge_chunks` vector records.
* **Tests:** Knowledge chunking and vector embedding generation test.
* **Definition of Done:** Reference playbooks embedded into `pgvector` with HNSW index.
* **Risks:** Missing vector index configuration.

---

### Phase 7 — Hybrid RAG Pipeline & Retrieval Engine
* **Objective:** Construct hybrid semantic vector + lexical search engine using Reciprocal Rank Fusion (RRF).
* **Features:** Vector search query, PostgreSQL full-text `tsvector` search query, RRF reranker, metadata filter.
* **Files Expected:** `src/lib/rag/retrieval.ts`, `src/lib/rag/rrf.ts`, `src/lib/rag/context.ts`.
* **Dependencies:** Phase 6.
* **Inputs:** Clause text and target jurisdiction.
* **Outputs:** Top-K retrieved `knowledge_chunks` with relevance scores.
* **Tests:** RAG recall test (`TC-RAG-01`, `TC-RAG-02`).
* **Definition of Done:** RAG pipeline retrieves relevant compliance chunks in < 500ms.
* **Risks:** Poor lexical/vector search weighting.

---

### Phase 8 — AI Risk Detection & Finding Generation
* **Objective:** Detect legal/compliance issues using specialized prompts, RAG context, and Zod schema validation.
* **Features:** Bounded risk detection prompt, prompt injection defenses, Zod schema enforcer, retry handler.
* **Files Expected:** `src/lib/ai/prompts/risk_detection.ts`, `src/lib/ai/risk_detector.ts`, `src/types/finding.ts`.
* **Dependencies:** Phase 5, Phase 7.
* **Inputs:** Classified clauses + retrieved RAG context + Review Profile.
* **Outputs:** `findings` database records in `NEW` state.
* **Tests:** Schema validation retry test (`TC-09`).
* **Definition of Done:** Structured findings generated with schema validity $\ge 95\%$.
* **Risks:** Invalid JSON responses from LLM provider.

---

### Phase 9 — Deterministic Risk Engine & Prioritization
* **Objective:** Compute transparent numerical prioritization scores outside the LLM using pure TypeScript logic.
* **Features:** Weighted scoring formula, severity policy mapper, compensating control deduction calculator.
* **Files Expected:** `src/lib/risk_engine/scoring.ts`, `src/lib/risk_engine/weights.ts`.
* **Dependencies:** Phase 8.
* **Inputs:** AI findings, category weights, requirement mandatory flags.
* **Outputs:** Updated `findings.prioritization_score` and `reviews.overall_risk_score`.
* **Tests:** Risk engine math unit test (`TC-UNIT-01`).
* **Definition of Done:** Reproducible risk scores generated deterministically across runs.
* **Risks:** Uncalibrated weight formulas causing score clustering.

---

### Phase 10 — Evidence Linkage & Human Review Workspace
* **Objective:** Build evidence graph builder and human review decision interface.
* **Features:** Finding-Evidence linker, split-pane workspace UI, decision modal, audit logger.
* **Files Expected:** `src/lib/evidence/builder.ts`, `src/app/reviews/[id]/page.tsx`, `src/components/review/*`.
* **Dependencies:** Phase 9.
* **Inputs:** Risk findings, user review actions (`CONFIRM`, `DISMISS`, `EDIT`).
* **Outputs:** Linked `finding_evidence` and `reviewer_actions` audit trail.
* **Tests:** Human review override test (`TC-10`).
* **Definition of Done:** Reviewer can confirm/dismiss findings and view contract evidence side-by-side.
* **Risks:** Unhandled state sync bugs between split panes.

---

### Phase 11 — Report Generation & Export Subsystem
* **Objective:** Render print-ready executive review reports and export to PDF and DOCX formats.
* **Features:** HTML report template builder, PDF rendering engine (`puppeteer`/`react-pdf`), DOCX exporter.
* **Files Expected:** `src/lib/reporting/builder.ts`, `src/lib/reporting/pdf.ts`, `src/app/api/reviews/[id]/report/route.ts`.
* **Dependencies:** Phase 10.
* **Inputs:** Completed review snapshot and audit log.
* **Outputs:** Stored report binary file and signed download URL.
* **Tests:** Report export test (`TC-11`).
* **Definition of Done:** Generated PDF contains complete executive summary, evidence matrix, and disclaimers.
* **Risks:** Export rendering layout breaks across pages.

---

### Phase 12 — Security Hardening & OWASP Auditing
* **Objective:** Enforce prompt injection defenses, API rate limiting, sensitive data protection, and OWASP LLM controls.
* **Features:** Request rate limiter middleware, input sanitizer, prompt sandbox validator, audit log viewer.
* **Files Expected:** `src/lib/security/sanitizer.ts`, `src/lib/security/rate_limiter.ts`, `src/middleware.ts`.
* **Dependencies:** Phase 11.
* **Inputs:** Red-team security test cases.
* **Outputs:** Hardened security boundary.
* **Tests:** Red-team prompt injection test suite (`TC-SEC-01` through `TC-SEC-04`).
* **Definition of Done:** 100% of red-team security tests pass without vulnerability.
* **Risks:** Overly restrictive sanitization breaking valid legal text.

---

### Phase 13 — Testing, Evaluation & Gold Dataset Benchmark
* **Objective:** Execute automated test suite and evaluate AI performance against 25-contract Gold Dataset.
* **Features:** Gold dataset test runner, precision/recall calculator, latency logger, evaluation report generator.
* **Files Expected:** `tests/gold_dataset/*`, `scripts/evaluate_gold_set.ts`.
* **Dependencies:** Phase 12.
* **Inputs:** 25 annotated gold contracts.
* **Outputs:** Empirical evaluation benchmark report (`docs/TESTING_STRATEGY.md` results).
* **Tests:** Complete unit, integration, RAG, and AI test suites.
* **Definition of Done:** Evaluation completed with actual measured metrics populated.
* **Risks:** Low F1 score on complex clause categories.

---

### Phase 14 — Production Packaging & Deployment
* **Objective:** Package web application for Vercel deployment and configure environment secrets.
* **Features:** Production build optimization, environment variable validation, deployment verification.
* **Files Expected:** `vercel.json`, `.env.production.example`, `README.md`.
* **Dependencies:** Phase 13.
* **Inputs:** Tested application repository.
* **Outputs:** Live deployed application environment.
* **Tests:** Deployment smoke test on production preview.
* **Definition of Done:** Clean automated deployment with working API routes and database connection.
* **Risks:** Environment variable mismatch in production.

---

### Phase 15 — AICL Evidence Preparation & Final Documentation
* **Objective:** Compile required AICL submission evidence, screenshots, architecture diagrams, and final project report mapping.
* **Features:** Capture UI workflow screenshots, compile test evidence, finalize `AICL_MAPPING.md`.
* **Files Expected:** `docs/AICL_MAPPING.md`, `docs/screenshots/*`, `docs/FINAL_PROJECT_SUMMARY.md`.
* **Dependencies:** Phase 14.
* **Inputs:** Working prototype and benchmark test results.
* **Outputs:** Submission-ready AICL project package.
* **Tests:** Compliance audit against AICL report template.
* **Definition of Done:** All 12 required AICL template sections fully mapped with evidence.
* **Risks:** Missing screenshots or unformatted references.
