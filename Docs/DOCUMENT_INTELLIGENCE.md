# LexGuard AI — Document Intelligence Engine Architecture

> **Document Status:** Implementation Specification  
> **Phase:** Phase 4 — Document Intelligence Engine Complete  
> **Source PRD:** `Docs/LexGuard_AI_Product_Requirements_Document.docx` (v1.0)

---

## 1. Subsystem Overview

The **Document Intelligence Engine** deterministically transforms stored PDF or DOCX contract binaries into a clean, page-aware relational representation consisting of:
* Extracted page text (`public.document_pages`)
* Structural section hierarchy (`public.document_sections`)
* Atomic contractual clause units (`public.clauses`)
* Stable clause identifiers (`CLAUSE-{documentId}-{sequenceFormatted}`)
* Exact source & page-range mapping (`page_start`, `page_end`)

```text
[ Stored Binary Object (PDF/DOCX) ]
                 │
                 ▼
[ Secure Retrieval: retrieveSourceDocumentBuffer ] ──► RLS session & tenant verification
                 │
                 ▼
     ┌───────────┴───────────┐
     ▼                       ▼
[ PDF Parser ]         [ DOCX Parser ]
(PDFParse Class)       (Mammoth Extractor)
     │                       │
     └───────────┬───────────┘
                 │
                 ▼
[ Structural Normalizer & Section Detector ] ──► Regex heading patterns (1., ARTICLE 8)
                 │
                 ▼
[ Hierarchical Clause Segmenter ]          ──► Multi-level patterns (1.1, 8(a)(i))
                 │                              Stable ID: CLAUSE-{docId}-{seq}
                 ▼
[ Dependency-Order Idempotent Persistence ] ──► Delete: 1. clauses 2. sections 3. pages
                 │                              Insert: pages ➔ sections ➔ clauses
                 ▼
[ Database Persistence: public.clauses ]   ──► Status: EXTRACTED ("Ready for AI Analysis")
```

---

## 2. Extraction Architecture & Parsers

### 2.1 PDF Extraction Model (`src/lib/document-processing/pdf.ts`)
- Uses `pdf-parse` (`PDFParse` class) to extract page-by-page text, character counts, and page order $1 \dots N$.
- PDF page boundaries are **authoritative**.
- Sets exact `page_start` and `page_end` based on actual PDF pages.

### 2.2 DOCX Extraction & Pagination Model (`src/lib/document-processing/docx.ts`)
- Uses `mammoth` for structural text extraction preserving paragraph order, headings, lists, and table row/column text.
- **DOCX Pagination Architectural Limitation Note:**
  > *Exact rendered DOCX pagination depends on document layout/rendering and is not guaranteed by the structural parser alone. A future DOCX-to-PDF rendering pipeline can provide authoritative rendered page numbers.*
- For DOCX, structural source-position mapping is used without fabricating physical rendered page numbers (`isEstimatedPage = true`).

---

## 3. Structural Normalization & Section Detection

- **Regex Engine:** Deterministically identifies major section headings matching standard legal conventions:
  - `SECTION 1. DEFINITIONS`
  - `ARTICLE II — CONFIDENTIALITY`
  - `SCHEDULE A. SERVICE LEVEL AGREEMENT`
  - `12. INDEMNIFICATION`
- **Fallback:** If no explicit section headers are detected, text is assigned to a default section (`GENERAL PROVISIONS`).
- **Section Ordering:** Preserves exact document sequence order (`sequence_order = 1, 2, 3...`).

---

## 4. Clause Segmentation & Stable Clause IDs

### 4.1 Hierarchical Clause Patterns
Supports nested contractual numbering patterns:
- Decimal numbering: `1.`, `1.1`, `1.1.1`
- Sub-clause lettering: `8(a)`, `8(b)`
- Roman sub-clause indexing: `8(a)(i)`, `8(a)(ii)`
- Substantive unnumbered paragraphs

### 4.2 Stable Clause ID Semantics
- Format: `CLAUSE-{documentId}-{sequenceFormatted}` (e.g. `CLAUSE-5f9d2e1a-000001`).
- **Semantics:** Deterministic for a specific document and processing version. ID invariance across future changes to the segmentation algorithm is not assumed.

### 4.3 Raw Source Text Preservation
- Exact contractual wording is preserved word-for-word in `clauses.raw_text`.
- Zero LLM summarizing, rewriting, or flattening of lists is performed.

---

## 5. Header / Footer & Table Normalization

### 5.1 Conservative Header/Footer Filter
- Identifies repeated header/footer lines appearing on >50% of pages in multi-page documents.
- Removes repeated lines only when matching high-confidence header/footer patterns (e.g. `"Page X of Y"`, `"CONFIDENTIAL"`).
- Substantive contract text is **never** removed based on position alone.

### 5.2 DOCX & PDF Table Preservation
- Preserves readable row and column text relationships (`Col 1 | Col 2 | Col 3`).
- Prevents table content from being flattened into arbitrary unordered text.

---

## 6. Dependency-Order Idempotency Strategy

When reprocessing a document, previous structural records are deleted in strict dependency order before inserting new extractions:
1. `clauses` (child table referencing `document_sections`)
2. `document_sections` (referencing `documents`)
3. `document_pages` (referencing `documents`)

This order prevents foreign-key constraint violations and ensures zero orphaned records.

---

## 7. Execution Model & Processing Status

- **Synchronous Execution Model:**
  > *Phase 4 uses synchronous processing for the prototype within the configured document-size limits (10MB / 50 pages). A background job/queue architecture is a future scalability enhancement.*
- **Status Mapping:**
  - Database status: `EXTRACTED`
  - User-facing UI label: **`Ready for AI Analysis`**

---

## 8. Phase 5 Integration Contract

Phase 4 produces the exact canonical input state required for Phase 5 (Clause Intelligence Engine):

```text
[ public.documents record ] ──► status = 'EXTRACTED'
                                       │
                                       ▼
                             [ public.clauses ]
                             - id (UUID)
                             - section_id (UUID)
                             - document_id (UUID)
                             - stable_clause_id (TEXT)
                             - raw_text (TEXT)
                             - page_start (INT)
                             - page_end (INT)
                                       │
                                       ▼ (Phase 5 Trigger)
                   Classify Clause Category & Risk Surface
```

Phase 4 contains **zero** LLM calls, zero embeddings, zero vector search, zero compliance retrieval, and zero risk scoring.
