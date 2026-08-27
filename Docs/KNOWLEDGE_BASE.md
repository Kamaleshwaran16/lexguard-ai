# LexGuard AI — Compliance Knowledge Base Architecture

> **Document Status:** Specification & Implementation Baseline  
> **Phase:** Phase 6 — Compliance Knowledge Base & Hybrid RAG Complete  
> **Source PRD:** `Docs/LexGuard_AI_Product_Requirements_Document.docx` (v1.0)

---

## 1. Subsystem Overview

The **Compliance Knowledge Base** stores version-controlled, evidence-grounded regulatory statutory baselines, official guidance, and corporate procurement playbooks used for downstream legal compliance evaluation (Phase 7+).

```text
[ Primary Authoritative Source ] (EUR-Lex GDPR Art 28/32/33 / Procurement Playbook)
              │
              ▼
[ Ingestion Pipeline: ingestKnowledgeSourcePipeline ] ──► Calculates SHA-256 Checksum Digest
              │
              ▼
[ Structural Legal Chunking ] ──► Splits on Article/Section/Paragraph boundaries
              │                   (300–500 words target, 50-word overlap)
              ▼
┌─────────────────────────────┴─────────────────────────────┐
▼                                                           ▼
[ Embedding Generation: text-embedding-3-small ]  [ PostgreSQL Lexical tsvector ]
(1536-dim Vector)                                 (English Dictionary GIN Index)
│                                                           │
▼                                                           ▼
[ pgvector HNSW Cosine Index ]                     [ GIN Full-Text Index ]
└─────────────────────────────┬─────────────────────────────┘
                              │
                              ▼
            [ Hybrid Retrieval: retrieveRelevantKnowledge ]
            1. Vector Top 20 Candidates (Cosine Similarity)
            2. Lexical Top 20 Candidates (ts_rank_cd)
            3. Reciprocal Rank Fusion (RRF) Reranker: 1/(60 + r_vec) + 1/(60 + r_lex)
            4. Active-Source Filter (ingestion_status = 'ACTIVE')
                              │
                              ▼
            [ Ranked Evidence Output: rrfScore ] ──► Consumed by Phase 7 Compliance Engine
```

---

## 2. Three-Tier Knowledge Authority Model

| Authority Tier | Tier Name | Description & Use | Example Sources |
| :--- | :--- | :--- | :--- |
| **Tier 1** | Primary Legal / Regulatory | Binding statutory regulations enacted by recognized legislative bodies. | EUR-Lex GDPR Regulation (EU) 2016/679 (Articles 28, 32, 33) |
| **Tier 2** | Official Guidance | Official guidance publications issued by supervisory authorities. | European Data Protection Board (EDPB) Guidelines |
| **Tier 3** | Internal / Organizational | Corporate procurement guidelines & playbook rules (NOT binding law). | LexGuard Commercial Procurement Risk Playbook v1.0 |

> [!CAUTION]
> **Tier 3 Labelling:** Tier 3 sources are strictly labeled `Source Type: Internal Playbook` and `Authority: LexGuard Demonstration Policy`. They are never presented as statutory law.

---

## 3. Source Authenticity vs. Source Integrity

- **Authenticity (Is the source genuine and issued by an official publisher?):**
  Verified via (1) trusted publisher domain (e.g. `eur-lex.europa.eu`), (2) canonical URL, and (3) administrator verification prior to activation (`ingestion_status = 'VERIFIED'`).
- **Integrity (Is the stored source content uncorrupted?):**
  Verified via server-side **SHA-256 content checksum** digest (`content_checksum`) calculated from raw source text buffer prior to chunking.

---

## 4. Global Platform vs. Organization-Private Model

- **Global Platform Sources (`organization_id IS NULL`):** Read-accessible to all authenticated tenants. Manageable **only** by platform admin role (`ADMIN`). Tenant admins cannot edit or delete global sources.
- **Organization-Private Sources (`organization_id = tenant_org_id`):** Accessible only to members of that specific organization. Managed via tenant admin role.

---

## 5. Source Version Immutability & Change Detection

Once activated, a source version is **immutable**. When an updated source is ingested:
1. System computes new SHA-256 digest.
2. Existing active version status switches to `SUPERSEDED` (`ingestion_status = 'SUPERSEDED'`).
3. New source version record (`v2.0`) is inserted as `ACTIVE`.
4. Historical contract review runs retain FK links to previous versions for reproducible auditability.

---

## 6. Citation & Provenance Integrity Assertions (`KB-INT-01` to `KB-INT-05`)

- `KB-INT-01`: 100% of chunks reference a valid `knowledge_sources` record (Zero orphan chunks).
- `KB-INT-02`: Chunk embedding model (`text-embedding-3-small` / 1536-dim) matches source version.
- `KB-INT-03`: All `ACTIVE` sources contain complete `authority`, `jurisdiction`, `authority_tier`, and `canonical_url` (or local fixture path).
- `KB-INT-04`: Every retrieved chunk payload contains `chunkId`, `sourceId`, `sectionReference`, `authorityTier`, `jurisdiction`, `canonicalUrl`.
- `KB-INT-05`: Non-`ACTIVE` sources (`SUPERSEDED`, `ARCHIVED`, `DRAFT`) are strictly excluded from retrieval queries.
