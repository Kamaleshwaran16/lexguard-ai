# LexGuard AI — Hybrid RAG Architecture & RRF Reranking

> **Document Status:** Architectural Specification  
> **Phase:** Phase 6 — Compliance Knowledge Base & Hybrid RAG Subsystem

---

## 1. Hybrid Retrieval Architecture

The LexGuard AI Hybrid RAG Retrieval Engine combines dense vector search (`pgvector`) with sparse lexical full-text search (`tsvector`), reranked using Reciprocal Rank Fusion (RRF).

```text
                     +------------------------------------+
                     |    User / Clause Query Text        |
                     +-----------------+------------------+
                                       |
             +-------------------------+-------------------------+
             | Dense Vector Pipeline                             | Lexical Full-Text Pipeline
             v                                                   v
 +-----------------------+                           +-----------------------+
 | pgvector HNSW Cosine  |                           |  PostgreSQL tsvector  |
 | Similarity Search     |                           |  Full-Text Search     |
 +-----------+-----------+                           +-----------+-----------+
             |                                                   |
             | Top 20 Candidates (Vector Rank)                   | Top 20 Candidates (Lexical Rank)
             +-----------------------+---------------------------+
                                     |
                                     v
                         +-----------------------+
                         | Reciprocal Rank       |
                         | Fusion (RRF) Reranker |
                         +-----------+-----------+
                                     |
                                     v
                         +-----------------------+
                         | Active-Source Filter  |
                         | (ingestion_status)    |
                         +-----------+-----------+
                                     |
                                     v
                         +-----------------------+
                         | Top K Evidence Chunks |
                         | (With Provenance)     |
                         +-----------------------+
```

---

## 2. Reciprocal Rank Fusion (RRF) Reranking Algorithm

$$RRF\_Score(d) = \frac{1}{60 + r_{\text{vector}}(d)} + \frac{1}{60 + r_{\text{lexical}}(d)}$$

- **Constant $k = 60$:** Smooths ranking impact between top candidates.
- **RRF Score Property:** Exposed as `rrfScore` (e.g. `0.0317`).
- **Display Mandate:** Displayed as **`RRF Score: 0.0317`**. Never converted to percentage relevance.

---

## 3. Structural-First Legal Chunking Strategy

1. **Legal Structural Boundaries:** Primary splits on `Article`, `Section`, `Subsection`, `Paragraph`.
2. **Size-Limited Caps:** Target chunk size $300\text{--}500$ words ($400\text{--}600$ tokens). Applied only when a single section is excessively long.
3. **Context Overlap:** 50-word sliding window overlap at section splits.
4. **Preservation Guarantee:** Important legal provisions are never arbitrarily fragmented.

---

## 4. Embedding Model Isolation

- **Model Configured:** OpenAI `text-embedding-3-small` (1536 dimensions).
- **Metadata Enforced:** Every chunk stores `embedding_model`, `embedding_dimension`, `embedding_version`.
- **Query Match Enforced:** Query embeddings must match chunk embedding model before similarity calculation.
