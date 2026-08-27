# LexGuard AI — Technology Decision Record (TDR)

> **Document Status:** Architectural Decision Record  
> **Source PRD:** `Docs/LexGuard_AI_Product_Requirements_Document.docx` (v1.0)  
> **Evaluation Focus:** Requirement-driven justification of technology stack selection.

---

## 1. Stack Evaluation Matrix

```
+-----------------------------------------------------------------------------------------------+
|                                      SELECTED TECH STACK                                      |
|                                                                                               |
|  [ FRONTEND ]    Next.js 14+ (App Router) + TypeScript 5.0+                                   |
|  [ UI SYSTEM ]   Tailwind CSS + shadcn/ui + Lucide Icons                                      |
|  [ BACKEND ]     Next.js Server API Routes + Node.js Runtime                                  |
|  [ DATABASE ]    PostgreSQL 15+ via Supabase Managed Service                                  |
|  [ VECTOR SEARCH]pgvector Extension (HNSW Indexing)                                           |
|  [ AI ADAPTER ]  LLM Provider Abstraction (OpenAI / Anthropic / Google GenAI via SDK)         |
|  [ EMBEDDINGS ]  OpenAI text-embedding-3-small (1536 dims)                                    |
|  [ PARSING ]     pdf-parse + mammoth (Local Node.js Document Intelligence Engine)             |
|  [ VALIDATION ]  Zod Schema Validation Engine                                                 |
|  [ DEPLOYMENT ]  Vercel Serverless Architecture                                               |
+-----------------------------------------------------------------------------------------------+
```

---

## 2. Granular Technology Evaluations

### 2.1 Frontend Framework: Next.js + TypeScript
* **Why It Fits PRD:** High-performance web application framework; built-in server-side rendering (SSR) and Server Actions; native API route support enables single-repository full-stack architecture for rapid prototype development. TypeScript provides strict compile-time typing across legal domain schemas.
* **Alternatives Evaluated:** React SPA (Vite) + Express Backend, Remix.js, SvelteKit.
* **Trade-Offs:** Serverless function cold starts on infrequent routes; SSR hydration state management complexity for heavy split-pane UI.
* **Recommendation:** **Accept Next.js + TypeScript.** Simplifies prototype repository while maintaining production-grade standards.

---

### 2.2 UI Component System: Tailwind CSS + shadcn/ui
* **Why It Fits PRD:** Delivers executive-grade, dark-mode-first aesthetic with full accessibility (WCAG 2.1 AA compliant keyboard navigation and high contrast). Copy-paste component architecture allows complete ownership without rigid NPM dependency locks.
* **Alternatives Evaluated:** Material UI (MUI), Ant Design, Chakra UI, Vanilla CSS.
* **Trade-Offs:** Requires utility class discipline to avoid messy inline JSX styling.
* **Recommendation:** **Accept Tailwind CSS + shadcn/ui.** Best speed-to-aesthetic ratio for professional legal workspaces.

---

### 2.3 Persistence & Vector Engine: PostgreSQL + Supabase + `pgvector`
* **Why It Fits PRD:** Relational storage handles complex legal entities (`reviews`, `clauses`, `findings`, `evidence`). Built-in `pgvector` extension allows storing vector embeddings in the exact same database, enabling unified SQL queries combining metadata filtering (`jurisdiction = 'EU'`) with dense vector cosine similarity search in a single transaction.
* **Alternatives Evaluated:** Dedicated Vector DB (Pinecone / Qdrant) + PostgreSQL, MongoDB.
* **Trade-Offs:** Dedicated vector databases scale better for 100M+ vectors, but `pgvector` with HNSW indexing handles up to 5M vectors with zero cross-database synchronization overhead.
* **Recommendation:** **Accept PostgreSQL + Supabase + pgvector.** Eliminates dual-database complexity while meeting all prototype scale requirements.

---

### 2.4 AI Provider Abstraction: Managed LLM Provider via Strategy Adapter
* **Why It Fits PRD:** PRD mandates provider flexibility. Adapter pattern (`LLMProvider`) allows swapping between OpenAI (`gpt-4o`), Anthropic (`claude-3-5-sonnet`), or Google (`gemini-1.5-pro`) via simple `.env` variable configuration without touching application logic.
* **Alternatives Evaluated:** Single Vendor SDK lock-in, Self-hosted local LLM (Ollama/vLLM), LangChain wrapper.
* **Trade-Offs:** Direct provider adapters require writing minimal SDK wrapper code; avoids heavy abstractions like LangChain which obscure prompt controls.
* **Recommendation:** **Accept Managed LLM Provider Abstraction.** Provides maximum reliability, low maintenance overhead, and strict output validation.

---

### 2.5 Document Parsing Engine: `pdf-parse` + `mammoth` (Local Node.js Engine)
* **Why It Fits PRD:** Runs locally within Node.js backend; keeps sensitive document text inside controlled application boundary without sending raw PDF binaries to unvetted third-party OCR cloud services. Preserves page offsets and structural line breaks.
* **Alternatives Evaluated:** Unstructured.io API, AWS Textract, LlamaParse.
* **Trade-Offs:** Local parsers struggle with complex multi-column scanned image PDFs without Tesseract OCR fallback.
* **Recommendation:** **Accept `pdf-parse` + `mammoth` for text-based PDF/DOCX.** Flag scanned image PDFs as unparseable in prototype phase with fallback notice.

---

### 2.6 Deployment Architecture: Vercel Serverless Architecture
* **Why It Fits PRD:** Native deployment platform for Next.js; automatic preview builds for git commits; zero-infrastructure serverless API routes.
* **Alternatives Evaluated:** AWS ECS / Docker Container, Render, Fly.io.
* **Trade-Offs:** Vercel serverless function execution limit (10s on hobby, 60s on pro) requires background job processing for long PDF pipelines.
* **Recommendation:** **Accept Vercel Deployment.** Decouple heavy processing using asynchronous status endpoints to remain within execution timeouts.
