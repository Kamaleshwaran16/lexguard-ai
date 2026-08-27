# LexGuard AI — System Architecture Plan

> **Document Status:** Implementation-Ready Architecture Blueprint  
> **Source PRD:** `Docs/LexGuard_AI_Product_Requirements_Document.docx` (v1.0)  
> **Target Environment:** Antigravity IDE / Vercel + Supabase (PostgreSQL + pgvector)

---

## 1. System Overview & Core Philosophy

LexGuard AI is an **AI-assisted legal document risk and compliance analysis platform** built to streamline first-pass contract reviews while preserving strict evidence traceability and human oversight. 

The architecture enforces a strict operational principle: **"Evidence before conclusion."**

To maintain technical credibility, security, and trustworthiness, the system clearly isolates four operational domains:
1. **AI-Generated Decisions / Observations:** Statistical suggestions, candidate clause classifications, initial issue surface detection, and draft remediation text.
2. **Deterministic Application Logic:** Document ingestion, structural parsing, hybrid vector/lexical retrieval, rules-based risk prioritization scoring, schema validation, and audit logging.
3. **User / Human Decisions:** Final finding status (`CONFIRMED`, `DISMISSED`, `EDITED`, `ESCALATED`), severity overrides, custom review notes, and report approval.
4. **Third-Party Services:** Managed LLM providers (e.g., OpenAI, Anthropic, Google GenAI), Supabase Object Storage, and authentication providers.

---

## 2. End-to-End System Architecture Diagram

```
+---------------------------------------------------------------------------------------------------+
|                                      LEXGUARD AI CLIENT (BROWSER)                                 |
|                                                                                                   |
|  [ Modern UI Shell: Next.js + Tailwind CSS + shadcn/ui ]                                         |
|  +---------------------+  +-------------------------+  +---------------------------------------+  |
|  | Document Upload Hub |  | Risk & Findings Matrix  |  | Split-Pane Evidence & Contract Viewer |  |
|  +---------------------+  +-------------------------+  +---------------------------------------+  |
|  +---------------------+  +-------------------------+  +---------------------------------------+  |
|  | Review Config      |  | Human Decision Controls |  | Report Preview & Export Generator     |  |
|  +---------------------+  +-------------------------+  +---------------------------------------+  |
+---------------------------------------------------+-----------------------------------------------+
                                                    | (HTTPS / REST API / Server Actions)
                                                    v
+---------------------------------------------------------------------------------------------------+
|                                   NEXT.JS BACKEND / API LAYER                                     |
|                                                                                                   |
|  +-----------------------------------+   +-----------------------------------------------------+  |
|  | Authentication & AuthZ Middleware |   | Security Guardrails (MIME, Token Budget, Input San)|  |
|  +-----------------------------------+   +-----------------------------------------------------+  |
|                                                                                                   |
|  +---------------------------------------------------------------------------------------------+  |
|  | PIPELINE ORCHESTRATOR & WORKFLOW ENGINE (Deterministic)                                      |  |
|  |                                                                                             |  |
|  |  +------------------------+      +------------------------+      +-----------------------+  |  |
|  |  | 1. Document Extraction | ---> | 2. Structural Parsing  | ---> | 3. Clause Segmenter   |  |  |
|  |  | (pdf-parse / mammoth)  |      | (Sections & Paragraphs)|      | (Stable Clause IDs)   |  |  |
|  |  +------------------------+      +------------------------+      +-----------------------+  |  |
|  |                                                                              |              |  |
|  |  +------------------------+      +------------------------+                  v              |  |
|  |  | 6. Deterministic Score | <--- | 5. Evidence Builder    | <--- +-----------------------+  |  |
|  |  | (Risk Scoring Engine)  |      | (Graph & Provenance)   |      | 4. AI Orchestrator    |  |  |
|  |  +------------------------+      +------------------------+      | (LLM + Hybrid RAG)    |  |  |
|  |               |                                                  +-----------------------+  |  |
|  +---------------|--------------------------------------------------------------|--------------+  |
+------------------|--------------------------------------------------------------|-----------------+
                   |                                                              |
                   | Interacts with                                               | Interacts with
                   v                                                              v
+-------------------------------------------------+     +-------------------------------------------+
|             PERSISTENCE & RETRIEVAL             |     |           THIRD-PARTY / AI SERVICES       |
|                                                 |     |                                           |
|  +-------------------------------------------+  |     |  +-------------------------------------+  |
|  | PostgreSQL (Supabase)                     |  |     |  | Managed LLM API (OpenAI / Gemini)   |  |
|  |  - Reviews, Documents, Pages, Clauses     |  |     |  |  - Clause Classifier                   |  |
|  |  - Findings, Evidence, Human Actions      |  |     |  |  - Structured Issue Extractor          |  |
|  |  - Analysis Runs, Audit Logs, Profiles    |  |     |  |  - Remediation Suggestion Generator   |  |
|  |  - RLS Policies (Tenant Isolation)        |  |     |  +-------------------------------------+  |
|  +-------------------------------------------+  |     |                                           |
|  | pgvector + tsvector (Hybrid Storage)      |  |     |  +-------------------------------------+  |
|  |  - Knowledge Base Chunks                  |  |     |  | Text Embedding Service                 |  |
|  |  - Dense Embeddings & Full-Text Index     |  |     |  |  - text-embedding-3 / text-multilingual|  |
|  +-------------------------------------------+  |     |  +-------------------------------------+  |
|  | Private Object Storage (Supabase Storage) |  |     |                                           |
|  |  - Encrypted Raw Documents (.pdf/.docx)   |  |     |                                           |
|  +-------------------------------------------+  |     |                                           |
+-------------------------------------------------+     +-------------------------------------------+
```

---

## 3. Layer-by-Layer Subsystem Architecture

### 3.1 Frontend Subsystem (Next.js App Router + TypeScript + Tailwind CSS + shadcn/ui)
* **Responsibility:** Provide an executive-grade, responsive, dark-mode-supported UI for legal and compliance teams.
* **Key Components:**
  * **Dashboard:** Workspace summary, active reviews, recent activity, system status.
  * **New Review Flow:** Profile selector (`Vendor Agreement - Privacy`), file dropzone with client-side validation.
  * **Processing Monitor:** Real-time pipeline execution progress bar with server-sent event (SSE) updates.
  * **Split-Pane Workspace:** Left pane displays interactive contract document with clause highlights; right pane displays prioritized finding cards with risk badges.
  * **Evidence Viewer Modal:** Side-by-side view showing raw contract excerpt vs retrieved compliance knowledge chunk.
  * **Human Decision Toolbar:** Action buttons (`Confirm`, `Dismiss`, `Edit`, `Escalate`) with modal for mandatory comments.
  * **Report Builder & Export Preview:** Dynamic view rendering executive summary, risk breakdown matrix, and audit log before export to PDF/DOCX.

### 3.2 Backend & API Subsystem (Next.js Server API / Route Handlers)
* **Responsibility:** Request routing, input validation, workflow orchestration, security enforcement, and response formatting.
* **Key Components:**
  * **Authentication Middleware:** Validates session tokens and populates `organization_id` context.
  * **Security Guard:** Validates file magic bytes, enforces 10MB/50-page limits, and sanitizes input.
  * **Pipeline Orchestrator:** Manages execution flow through document parsing, clause extraction, RAG retrieval, LLM analysis, scoring, and persistence.
  * **Async Task Queue:** Decouples heavy document parsing and LLM operations from HTTP request thread.

### 3.3 Document Ingestion & Storage Subsystem (Phase 3 Implemented)
* **Responsibility:** Ingest unstructured raw files (.pdf, .docx), validate format/magic bytes, compute SHA-256 checksums, persist in private object storage, and create `documents` database records with status `PENDING` ("Queued for Analysis").
* **Process Steps:**
  1. **File Ingestion:** Client dropzone accepts PDF and DOCX files up to 10MB (`REVIEW_CONFIG`).
  2. **Validation:** Server verifies size, non-zero buffer, extensions, magic bytes (`%PDF-` for PDF, `PK\x03\x04` for DOCX), and mandatory OpenXML container structures (`[Content_Types].xml`, `word/`).
  3. **Checksum & Duplicates:** Server computes SHA-256 digest from buffer and rejects duplicate uploads within the review session.
  4. **Private Storage:** Stores raw binary in private Supabase Storage (`lexguard-documents`) under path `private/organization/<orgId>/reviews/<reviewId>/documents/<docId>/<docId>.<ext>`.
  5. **Metadata Persistence:** Creates `public.documents` row with `processing_status = 'PENDING'`. Includes rollback cleanup if DB insert fails.
  6. **Secure Access:** Generates temporary 15-minute signed URLs for authorized user download.

### 3.4 Document Intelligence Engine Subsystem (Phase 4 Implemented)
* **Responsibility:** Deterministically parse PDF and DOCX binary files into page-aware text, structural sections, and atomic contractual clauses with stable identifiers.
* **Process Steps:**
  1. **Secure Retrieval:** Fetch raw binary buffer from private Supabase Storage after session and tenant check (`retrieveSourceDocumentBuffer`).
  2. **Text Parsing:** Extract page text preserving PDF page boundaries (`PDFParse`) or DOCX OpenXML structural paragraphs, headings, and tables (`mammoth`).
  3. **Section Detection:** Identify structural legal section headings (`SECTION 1. DEFINITIONS`, `ARTICLE II`) using deterministic regex patterns.
  4. **Clause Segmentation:** Split sections into atomic contractual clauses supporting hierarchical patterns (`1.`, `1.1`, `8(a)(i)`). Generate stable IDs (`CLAUSE-{docId}-{seq}`).
  5. **Idempotent Persistence:** Clear previous structural records in strict dependency order (clauses ➔ sections ➔ pages) and insert new records into `document_pages`, `document_sections`, `clauses`.
  6. **Status Update:** Set `documents.processing_status = 'EXTRACTED'` (UI label: **Ready for AI Analysis**).
  7. **Strict Scope:** Zero LLM inference, zero embeddings, zero vector search, zero RAG, and zero risk scoring (reserved for Phase 5+).

### 3.4 AI Orchestration & LLM Provider Abstraction
* **Responsibility:** Perform bounded AI observations without vendor lock-in.
* **Design Pattern:** Strategy Pattern via `LLMProvider` interface.
```typescript
interface LLMProvider {
  classifyClause(text: string, categories: string[]): Promise<ClauseClassificationResult>;
  detectRisks(clauseText: string, context: RAGContext, profile: ReviewProfile): Promise<RawFinding[]>;
  generateRemediation(originalText: string, finding: Finding): Promise<RemediationSuggestion>;
}
```
* **Prompt Management Engine:** Prompts stored as versioned templates (`prompts/v1/risk_detection.ts`). Enforces strict `<untrusted_document_content>` tagging for injection defense.
* **Structured Output Validation:** Intercepts LLM outputs via Zod schema parsers (`FindingSchema.parse(json)`). Triggers automated repair prompt on schema mismatch (max 2 retries).

### 3.5 Compliance Knowledge Base & Hybrid RAG Pipeline
* **Responsibility:** Retrieve authoritative, version-controlled compliance rules, playbooks, and regulatory guidelines to ground AI risk findings.
* **Knowledge Ingestion:** Convert legal playbooks and regulatory guidelines into `KnowledgeChunk` records (300-500 words) with metadata (`source_id`, `authority`, `jurisdiction`, `effective_date`, `version`).
* **Hybrid Retrieval Architecture:**
  1. **Dense Vector Search:** Compute cosine similarity between clause vector and `knowledge_chunks.embedding` using `pgvector`.
  2. **Lexical Full-Text Search:** Query PostgreSQL `tsvector` column using BM25 syntax for specific legal keywords (`"uncapped liability"`, `"GDPR Article 28"`).
  3. **Reciprocal Rank Fusion (RRF):** Combine vector rank ($R_{vec}$) and lexical rank ($R_{lex}$) into unified rank score: $Score = \frac{1}{60 + R_{vec}} + \frac{1}{60 + R_{lex}}$.
  4. **Metadata Filtering:** Enforce strict filtering (`jurisdiction = profile.jurisdiction` AND `status = 'ACTIVE'`).

### 3.6 Deterministic Risk & Evidence Engine
* **Responsibility:** Calculate final risk prioritization scores deterministically and build immutable evidence links.
* **Deterministic Risk Scoring Algorithm:**
  $$\text{PrioritizationScore} = \left( W_{\text{severity}} \times 40 \right) + \left( W_{\text{category}} \times 30 \right) + \left( W_{\text{req}} \times 20 \right) + \left( \text{Confidence} \times 10 \right) - \text{CompensatingControlDeduction}$$
  * *Severity Weights:* `CRITICAL` = 1.0, `HIGH` = 0.75, `MEDIUM` = 0.50, `LOW` = 0.25.
  * *Category Weights:* Derived from active `ReviewProfile` (e.g., `liability` = 1.0, `notices` = 0.2).
  * *Strict Rule:* The score is calculated exclusively by pure TypeScript code, NOT by the LLM.
* **Evidence Graph Builder:** Constructs a verifiable JSON record for every finding linking `clause_id`, `page_number`, `exact_quote`, `knowledge_chunk_id`, and `source_section`. Findings lacking valid contract evidence are rejected by rule.

### 3.7 Human Review Workspace & Audit Subsystem
* **Responsibility:** Empower human legal reviewers to make final binding decisions and log every action for regulatory compliance.
* **State Machine:**
  $$\text{NEW} \longrightarrow \text{IN\_REVIEW} \longrightarrow \begin{cases} \text{CONFIRMED} \\ \text{DISMISSED} \\ \text{EDITED} \\ \text{ESCALATED} \end{cases}$$
* **Audit Logging:** Every decision creates an append-only `ReviewerAction` entry capturing `user_id`, `timestamp`, `finding_id`, `action`, `previous_state`, `new_state`, `comment`, and system snapshot. Original AI observations are never overwritten.

### 3.8 Database & Persistence Subsystem (PostgreSQL / Supabase)
* **Responsibility:** Transactional persistence, relational integrity, vector index, and row-level tenant isolation.
* **Key Tables:** `users`, `organizations`, `reviews`, `documents`, `document_pages`, `document_sections`, `clauses`, `findings`, `finding_evidence`, `review_profiles`, `compliance_requirements`, `knowledge_sources`, `knowledge_chunks`, `reviewer_actions`, `analysis_runs`, `prompt_versions`, `reports`.
* **Security:** Row-Level Security (RLS) enabled on every table checking `organization_id = auth.jwt() -> 'organization_id'`.

---

## 4. Third-Party Integration Points

| Integration | Technology / Provider | Communication Method | Security Mechanism |
| ----------- | --------------------- | -------------------- | ------------------ |
| **LLM Inference** | OpenAI / Gemini API | HTTPS / REST (Server-only) | Server-side API key in env variable (`OPENAI_API_KEY`) |
| **Vector Embeddings** | OpenAI `text-embedding-3-small` | HTTPS / REST (Server-only) | Server-side API key |
| **Object Storage** | Supabase Storage Bucket | SDK / Signed URLs | Private bucket, 15-min signed URLs |
| **Database Host** | Supabase PostgreSQL | Direct TCP / SSL | Connection pooling, password auth, RLS |
| **Deployment** | Vercel Platform | Edge / Serverless Functions | Serverless env secrets, strict headers |
