# LexGuard AI — Database Design Specification

> **Document Status:** Implementation-Ready Schema Blueprint  
> **Target Database Engine:** PostgreSQL 15+ (Supabase) with `pgvector` Extension Enabled  
> **Source PRD:** `Docs/LexGuard_AI_Product_Requirements_Document.docx` (v1.0)

---

## 1. Schema Design Overview & ERD Concept

The database design provides relational integrity, version traceability, deterministic scoring inputs, audit logging, and row-level tenant isolation.

```
                      +------------------+
                      |  organizations   |
                      +--------+---------+
                               | 1
                               |
                               | N
                      +--------v---------+          +-----------------------+
                      |      users       |          |    review_profiles    |
                      +--------+---------+          +-----------+-----------+
                               | 1                              | 1
                               |                                |
                               | N                              | N
                      +--------v--------------------------------v---+
                      |                   reviews                   |
                      +--------+------------------------------------+
                               | 1
                               |
            +------------------+------------------+
            | 1                                   | 1
            | N                                   | N
   +--------v---------+                  +--------v---------+
   |    documents     |                  |  analysis_runs   |
   +--------+---------+                  +------------------+
            | 1
            |
            +-----------------------+
            | 1                     | 1
            | N                     | N
   +--------v---------+    +--------v---------+
   |  document_pages  |    |document_sections |
   +------------------+    +--------+---------+
                                    | 1
                                    | N
                           +--------v---------+
                           |     clauses      |
                           +--------+---------+
                                    | 1
                                    | N
                           +--------v---------+          +-----------------------+
                           |     findings     |<-------->|   finding_evidence    |
                           +--------+---------+    N   M +-----------+-----------+
                                    | 1                              | N
                                    | N                              |
                           +--------v---------+                      | 1
                           | reviewer_actions |                      |
                           +------------------+             +--------v---------+
                                                            |  knowledge_chunks|
                                                            +--------+---------+
                                                                     | N
                                                                     | 1
                                                            +--------v---------+
                                                            | knowledge_sources|
                                                            +------------------+
```

---

## 2. Table Specifications

### 2.1 `organizations`
* **Purpose:** Multi-tenant boundary representing enterprise customers or legal departments.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `name` (TEXT, NOT NULL)
  * `slug` (TEXT, UNIQUE, NOT NULL)
  * `created_at` (TIMESTAMPTZ, default: `now()`)
  * `updated_at` (TIMESTAMPTZ, default: `now()`)
* **Relationships:** Has many `users`, `reviews`, `knowledge_sources`, `review_profiles`.
* **Indexes:** `idx_organizations_slug` (UNIQUE)
* **Security:** Access restricted to platform admins; isolated boundary for RLS policies.

### 2.2 `users`
* **Purpose:** User identities, roles, and profile metadata.
* **Primary Key:** `id` (UUID, matches Supabase `auth.users.id`)
* **Fields:**
  * `organization_id` (UUID, REFERENCES `organizations(id)`, NOT NULL)
  * `email` (TEXT, UNIQUE, NOT NULL)
  * `full_name` (TEXT)
  * `role` (TEXT, CHECK: `role IN ('ADMIN', 'LEGAL_REVIEWER', 'PROCUREMENT_MANAGER', 'AUDITOR')`)
  * `created_at` (TIMESTAMPTZ, default: `now()`)
* **Relationships:** Belongs to `organization`, creates `reviews`, performs `reviewer_actions`.
* **Indexes:** `idx_users_org_id`, `idx_users_email`
* **Security:** Users can only view/edit records within their `organization_id`.

### 2.3 `review_profiles`
* **Purpose:** Versioned review configuration defining contract type, jurisdiction, required clauses, and scoring policies.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `organization_id` (UUID, REFERENCES `organizations(id)`, NULLABLE for system profiles)
  * `name` (TEXT, NOT NULL) — e.g. "Vendor Agreement - Privacy & Risk"
  * `version` (TEXT, NOT NULL) — e.g. "1.0.0"
  * `contract_type` (TEXT, NOT NULL) — e.g. "VENDOR_AGREEMENT", "NDA", "DPA"
  * `jurisdiction` (TEXT, NOT NULL) — e.g. "US-DELAWARE", "EU-GDPR"
  * `review_domains` (JSONB, NOT NULL) — Array of domain categories
  * `required_clauses` (JSONB, NOT NULL) — Mandatory clause list
  * `severity_policy` (JSONB, NOT NULL) — Weight mapping matrix
  * `is_active` (BOOLEAN, default: `true`)
  * `created_at` (TIMESTAMPTZ, default: `now()`)
* **Relationships:** Applied to many `reviews`; links to `compliance_requirements`.
* **Indexes:** `idx_profiles_org_contract`
* **Security:** System profiles read-only; custom profiles scoped to `organization_id`.

### 2.4 `reviews`
* **Purpose:** Root container for a specific legal document analysis session.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `organization_id` (UUID, REFERENCES `organizations(id)`, NOT NULL)
  * `created_by` (UUID, REFERENCES `users(id)`, NOT NULL)
  * `profile_id` (UUID, REFERENCES `review_profiles(id)`, NOT NULL)
  * `title` (TEXT, NOT NULL)
  * `status` (TEXT, CHECK: `status IN ('DRAFT', 'UPLOADING', 'PROCESSING', 'ANALYZED', 'IN_REVIEW', 'COMPLETED', 'FAILED')`)
  * `overall_risk_score` (NUMERIC(5,2)) — Calculated deterministic score (0.00 - 100.00)
  * `risk_band` (TEXT, CHECK: `risk_band IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')`)
  * `created_at` (TIMESTAMPTZ, default: `now()`)
  * `completed_at` (TIMESTAMPTZ)
* **Relationships:** Belongs to `organization`, `user`, `review_profile`; has many `documents`, `findings`, `analysis_runs`, `reports`.
* **Indexes:** `idx_reviews_org_status`, `idx_reviews_created_by`
* **Security:** Enforce RLS by `organization_id`.

### 2.5 `documents`
* **Purpose:** Stores metadata and storage references for uploaded contract files.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `review_id` (UUID, REFERENCES `reviews(id)` ON DELETE CASCADE, NOT NULL)
  * `filename` (TEXT, NOT NULL)
  * `file_size_bytes` (INT, NOT NULL)
  * `content_type` (TEXT, NOT NULL) — `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `text/plain`
  * `storage_key` (TEXT, NOT NULL) — Private storage path
  * `sha256_checksum` (TEXT, NOT NULL)
  * `page_count` (INT)
  * `language` (TEXT, default: 'en')
  * `processing_status` (TEXT, default: 'PENDING')
  * `created_at` (TIMESTAMPTZ, default: `now()`)
* **Relationships:** Belongs to `review`; has many `document_pages`, `document_sections`.
* **Indexes:** `idx_documents_review_id`, `idx_documents_checksum`
* **Security:** Private bucket access via signed URLs; RLS by parent review org.

### 2.6 `document_pages`
* **Purpose:** Page-level text extraction and layout coordinates.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `document_id` (UUID, REFERENCES `documents(id)` ON DELETE CASCADE, NOT NULL)
  * `page_number` (INT, NOT NULL)
  * `raw_text` (TEXT, NOT NULL)
  * `character_count` (INT, NOT NULL)
* **Relationships:** Belongs to `document`.
* **Indexes:** `idx_doc_pages_doc_num` (UNIQUE on `document_id`, `page_number`)
* **Security:** Inherits security boundary from `document`.

### 2.7 `document_sections`
* **Purpose:** Structural hierarchy (headings, chapters, major divisions) detected in the contract.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `document_id` (UUID, REFERENCES `documents(id)` ON DELETE CASCADE, NOT NULL)
  * `section_number` (TEXT) — e.g. "Section 14"
  * `heading_title` (TEXT, NOT NULL) — e.g. "LIMITATION OF LIABILITY"
  * `sequence_order` (INT, NOT NULL)
* **Relationships:** Belongs to `document`; has many `clauses`.
* **Indexes:** `idx_doc_sections_doc_seq`

### 2.8 `clauses`
* **Purpose:** Atomic contractual text segments serving as baseline units for AI analysis and evidence linking.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `section_id` (UUID, REFERENCES `document_sections(id)` ON DELETE CASCADE, NOT NULL)
  * `document_id` (UUID, REFERENCES `documents(id)` ON DELETE CASCADE, NOT NULL)
  * `stable_clause_id` (TEXT, NOT NULL) — e.g. `CLAUSE-DOC01-042`
  * `raw_text` (TEXT, NOT NULL)
  * `page_start` (INT, NOT NULL)
  * `page_end` (INT, NOT NULL)
  * `classified_category` (TEXT) — e.g. `LIABILITY`, `DATA_PROTECTION`
  * `classification_confidence` (NUMERIC(3,2))
  * `created_at` (TIMESTAMPTZ, default: `now()`)
* **Relationships:** Belongs to `section` and `document`; has many `findings`.
* **Indexes:** `idx_clauses_doc_id`, `idx_clauses_stable_id`, `idx_clauses_category`

### 2.9 `findings`
* **Purpose:** AI-generated or human-added issue observations.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `review_id` (UUID, REFERENCES `reviews(id)` ON DELETE CASCADE, NOT NULL)
  * `primary_clause_id` (UUID, REFERENCES `clauses(id)`, NULLABLE for missing clause findings)
  * `category` (TEXT, NOT NULL)
  * `issue_type` (TEXT, CHECK: `issue_type IN ('missing_clause', 'weak_clause', 'ambiguous_clause', 'conflict', 'exposure', 'compliance_gap', 'unusual_provision')`, NOT NULL)
  * `severity` (TEXT, CHECK: `severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL')`, NOT NULL)
  * `confidence` (NUMERIC(3,2), NOT NULL)
  * `finding_statement` (TEXT, NOT NULL)
  * `rationale` (TEXT, NOT NULL)
  * `recommendation` (TEXT, NOT NULL)
  * `status` (TEXT, CHECK: `status IN ('NEW', 'IN_REVIEW', 'CONFIRMED', 'DISMISSED', 'EDITED', 'ESCALATED')`, default: 'NEW')
  * `remediation_draft` (TEXT)
  * `prioritization_score` (NUMERIC(5,2), NOT NULL)
  * `created_at` (TIMESTAMPTZ, default: `now()`)
* **Relationships:** Belongs to `review`, `clause`; has many `finding_evidence`, `reviewer_actions`.
* **Indexes:** `idx_findings_review_severity`, `idx_findings_status`

### 2.10 `finding_evidence`
* **Purpose:** Traceability join table linking findings to exact contract clauses and retrieved knowledge chunks.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `finding_id` (UUID, REFERENCES `findings(id)` ON DELETE CASCADE, NOT NULL)
  * `clause_id` (UUID, REFERENCES `clauses(id)`)
  * `knowledge_chunk_id` (UUID, REFERENCES `knowledge_chunks(id)`)
  * `evidence_type` (TEXT, CHECK: `evidence_type IN ('CONTRACT_EXCERPT', 'COMPLIANCE_SOURCE', 'PLAYBOOK_RULE')`, NOT NULL)
  * `page_number` (INT)
  * `excerpt` (TEXT, NOT NULL)
  * `relevance_score` (NUMERIC(3,2))
* **Relationships:** Joins `findings` to `clauses` and `knowledge_chunks`.
* **Indexes:** `idx_evidence_finding_id`, `idx_evidence_clause_id`

### 2.11 `knowledge_sources`
* **Purpose:** Approved, versioned legal/compliance reference documents (playbooks, statutes, GDPR, NIST).
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `organization_id` (UUID, REFERENCES `organizations(id)`, NULLABLE for global standard sources)
  * `title` (TEXT, NOT NULL) — e.g. "EU General Data Protection Regulation (GDPR)"
  * `authority` (TEXT, NOT NULL) — e.g. "European Parliament"
  * `jurisdiction` (TEXT, NOT NULL) — e.g. "EU"
  * `document_type` (TEXT, NOT NULL) — e.g. "REGULATION", "STATUTE", "INTERNAL_PLAYBOOK"
  * `version` (TEXT, NOT NULL) — e.g. "2026.1"
  * `effective_date` (DATE, NOT NULL)
  * `status` (TEXT, CHECK: `status IN ('ACTIVE', 'DRAFT', 'DEPRECATED')`, default: 'ACTIVE')
  * `canonical_url` (TEXT)
  * `created_at` (TIMESTAMPTZ, default: `now()`)
* **Relationships:** Has many `knowledge_chunks`.
* **Indexes:** `idx_kb_sources_jurisdiction_status`

### 2.12 `knowledge_chunks`
* **Purpose:** Retrievable semantic text blocks with vector embeddings.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `source_id` (UUID, REFERENCES `knowledge_sources(id)` ON DELETE CASCADE, NOT NULL)
  * `section_reference` (TEXT, NOT NULL) — e.g. "Article 28(3)(a)"
  * `chunk_text` (TEXT, NOT NULL)
  * `embedding` (vector(1536)) — OpenAI `text-embedding-3-small` vector
  * `tsv_content` (TSVECTOR) — Full-text search index
  * `token_count` (INT, NOT NULL)
* **Relationships:** Belongs to `knowledge_source`; referenced by `finding_evidence`.
* **Indexes:**
  * `idx_chunks_embedding` (HNSW / IVFFlat on `embedding` using `vector_cosine_ops`)
  * `idx_chunks_tsvector` (GIN on `tsv_content`)

### 2.13 `compliance_requirements`
* **Purpose:** Granular checkable rules extracted from knowledge sources for review profiles.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `profile_id` (UUID, REFERENCES `review_profiles(id)` ON DELETE CASCADE, NOT NULL)
  * `source_id` (UUID, REFERENCES `knowledge_sources(id)`, NOT NULL)
  * `requirement_code` (TEXT, NOT NULL) — e.g. "REQ-PRIV-001"
  * `description` (TEXT, NOT NULL)
  * `mandatory` (BOOLEAN, default: `true`)
  * `target_clause_categories` (JSONB, NOT NULL)
* **Relationships:** Belongs to `review_profile` and `knowledge_source`.
* **Indexes:** `idx_comp_req_profile`

### 2.14 `analysis_runs`
* **Purpose:** Audit record capturing technical metadata of an AI processing run.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `review_id` (UUID, REFERENCES `reviews(id)` ON DELETE CASCADE, NOT NULL)
  * `model_provider` (TEXT, NOT NULL) — e.g. "OPENAI"
  * `model_name` (TEXT, NOT NULL) — e.g. "gpt-4o"
  * `prompt_version` (TEXT, NOT NULL) — e.g. "v1.2.0"
  * `knowledge_base_version` (TEXT, NOT NULL)
  * `total_prompt_tokens` (INT)
  * `total_completion_tokens` (INT)
  * `estimated_cost_usd` (NUMERIC(8,4))
  * `execution_time_ms` (INT)
  * `status` (TEXT, CHECK: `status IN ('RUNNING', 'COMPLETED', 'FAILED')`)
  * `error_log` (TEXT)
  * `started_at` (TIMESTAMPTZ, default: `now()`)
* **Relationships:** Belongs to `review`.
* **Indexes:** `idx_runs_review_id`

### 2.15 `prompt_versions`
* **Purpose:** Registry tracking immutable prompt engineering templates.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `prompt_key` (TEXT, NOT NULL) — e.g. "RISK_DETECTION_MAIN"
  * `version` (TEXT, NOT NULL) — e.g. "1.2.0"
  * `template_body` (TEXT, NOT NULL)
  * `system_instruction` (TEXT, NOT NULL)
  * `created_at` (TIMESTAMPTZ, default: `now()`)
* **Indexes:** `idx_prompts_key_version` (UNIQUE)

### 2.16 `reviewer_actions`
* **Purpose:** Append-only human decision audit trail.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `finding_id` (UUID, REFERENCES `findings(id)` ON DELETE CASCADE, NOT NULL)
  * `user_id` (UUID, REFERENCES `users(id)`, NOT NULL)
  * `action` (TEXT, CHECK: `action IN ('CONFIRM', 'DISMISS', 'EDIT_SEVERITY', 'ADD_COMMENT', 'ESCALATE', 'REQUEST_REMEDIATION')`, NOT NULL)
  * `previous_status` (TEXT)
  * `new_status` (TEXT, NOT NULL)
  * `previous_severity` (TEXT)
  * `new_severity` (TEXT)
  * `reviewer_comment` (TEXT)
  * `created_at` (TIMESTAMPTZ, default: `now()`)
* **Relationships:** Belongs to `finding` and `user`.
* **Indexes:** `idx_actions_finding_id`, `idx_actions_user_id`

### 2.17 `reports`
* **Purpose:** Immutable generated review artifacts.
* **Primary Key:** `id` (UUID, default: `gen_random_uuid()`)
* **Fields:**
  * `review_id` (UUID, REFERENCES `reviews(id)` ON DELETE CASCADE, NOT NULL)
  * `generated_by` (UUID, REFERENCES `users(id)`, NOT NULL)
  * `report_version` (TEXT, NOT NULL) — e.g. "1.0"
  * `format` (TEXT, CHECK: `format IN ('PDF', 'DOCX', 'JSON')`, NOT NULL)
  * `storage_key` (TEXT, NOT NULL)
  * `snapshot_data` (JSONB, NOT NULL) — Complete freeze of review state and audit log
  * `created_at` (TIMESTAMPTZ, default: `now()`)
* **Relationships:** Belongs to `review` and `user`.
* **Indexes:** `idx_reports_review_id`

---

## 3. Database Security & Tenant Isolation (RLS Policies)

PostgreSQL Row-Level Security (RLS) policies enforce multi-tenant security on every query:

```sql
-- Enable RLS on core tables
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE findings ENABLE ROW LEVEL SECURITY;

-- Review Isolation Policy
CREATE POLICY review_tenant_isolation ON reviews
    FOR ALL
    USING (organization_id = (auth.jwt() ->> 'organization_id')::uuid);

-- Finding Isolation Policy (via review join)
CREATE POLICY finding_tenant_isolation ON findings
    FOR ALL
    USING (
        review_id IN (
            SELECT id FROM reviews 
            WHERE organization_id = (auth.jwt() ->> 'organization_id')::uuid
        )
    );
```
