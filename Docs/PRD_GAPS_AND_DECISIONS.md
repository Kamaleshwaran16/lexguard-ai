# LexGuard AI — PRD Gaps & Engineering Implementation Decisions

> **Document Purpose:** Explicitly document areas where the Product Requirements Document (PRD) leaves architectural or implementation choices unspecified.  
> **Mandatory Rule:** Recommendations in this document are explicitly marked as **IMPLEMENTATION DECISIONS**, not pre-existing PRD requirements.

---

## 1. Summary of Identified Gaps

| Gap ID | Dimension | Missing Decision | Impact | Status |
| ------ | --------- | ---------------- | ------ | ------ |
| **GAP-01** | Legal Domain | Initial Primary Contract Type | Controls initial parser rules & test dataset focus | Recommended |
| **GAP-02** | Legal Domain | Initial Primary Jurisdiction | Governs compliance knowledge source selection | Recommended |
| **GAP-03** | RAG / KB | Initial Compliance Knowledge Base Sources | Controls ground-truth RAG retrieval baseline | Recommended |
| **GAP-04** | AI System | Default Managed LLM Provider & Model | Influences API SDK, latency, and cost | Recommended |
| **GAP-05** | AI System | Vector Embedding Model & Dimensions | Dictates vector column schema in `pgvector` | Recommended |
| **GAP-06** | Infrastructure | Object Storage Provider | Impacts file upload and signed URL SDKs | Recommended |
| **GAP-07** | Infrastructure | User Authentication Mechanism | Governs JWT token layout and session middleware | Recommended |
| **GAP-08** | Compliance | Document Retention & Auto-Purge Policy | Dictates database retention cron configuration | Recommended |
| **GAP-09** | Infrastructure | Deployment Platform Host | Dictates environment variables and CI/CD build scripts | Recommended |

---

## 2. Granular Gap Evaluations & Engineering Recommendations

### 2.1 GAP-01: Initial Primary Contract Type for Prototype
* **Missing Decision:** The PRD mentions vendor agreements, NDAs, and DPAs, but does not state which single contract type MUST be the primary focus for initial MVP calibration and testing.
* **Why It Matters:** The clause taxonomy, required clause rules, and gold evaluation dataset must be calibrated against a specific contract domain.
* **Options:**
  1. *Option A:* Commercial Vendor SLA / Service Agreement.
  2. *Option B:* Non-Disclosure Agreement (NDA).
  3. *Option C:* Data Processing Addendum (DPA).
* **Recommendation:** **Option A: Commercial Vendor Service Agreement.** Vendor agreements contain the richest diversity of clause categories (Liability, Indemnity, Data Protection, Termination, IP, Payment).
* **Classification:** `[IMPLEMENTATION DECISION]`

---

### 2.2 GAP-02: Initial Primary Legal Jurisdiction
* **Missing Decision:** PRD specifies multi-jurisdiction capability as a future goal, but does not fix the exact default jurisdiction for the initial prototype review profile.
* **Why It Matters:** Determines statutory references, GDPR vs US state law defaults, and knowledge base baseline.
* **Options:**
  1. *Option A:* US Commercial Law (Delaware Jurisdiction Baseline).
  2. *Option B:* European Union (EU GDPR / Privacy Focus).
  3. *Option C:* Generic International Commercial Baseline.
* **Recommendation:** **Option A: US Commercial Law (Delaware Baseline) with EU-GDPR Privacy Annex.** Provides high relevance for standard procurement contracts while enabling robust GDPR data protection compliance checks.
* **Classification:** `[IMPLEMENTATION DECISION]`

---

### 2.3 GAP-03: Initial Compliance Knowledge Base Sources
* **Missing Decision:** PRD requires RAG over "approved knowledge sources", but does not specify the exact standard document files to ingest for the initial prototype.
* **Why It Matters:** RAG retrieval cannot function without concrete, authoritative text files in the vector database.
* **Options:**
  1. *Option A:* EU GDPR Articles 28, 32, 33 + Standard Procurement Playbook.
  2. *Option B:* NIST AI RMF 1.0 + ISO 27001 Security Annex.
  3. *Option C:* Synthetic custom legal playbook exclusively.
* **Recommendation:** **Option A: EU GDPR Data Protection Articles + Standard Commercial Procurement Risk Playbook.** Delivers authoritative statutory rules alongside practical commercial guidance.
* **Classification:** `[IMPLEMENTATION DECISION]`

---

### 2.4 GAP-04: Default Managed LLM Provider & Model Choice
* **Missing Decision:** PRD mandates an LLM abstraction layer, but does not select the default provider for primary prototype deployment.
* **Why It Matters:** Determines backend SDK dependencies and environment key requirements.
* **Options:**
  1. *Option A:* OpenAI `gpt-4o` / `gpt-4o-mini`.
  2. *Option B:* Anthropic `claude-3-5-sonnet`.
  3. *Option C:* Google `gemini-1.5-pro`.
* **Recommendation:** **Option A: OpenAI `gpt-4o` as primary default**, with full adapter interface supporting fallback to Gemini or Anthropic via `.env`.
* **Classification:** `[IMPLEMENTATION DECISION]`

---

### 2.5 GAP-05: Vector Embedding Model Selection & Dimensions
* **Missing Decision:** PRD specifies `pgvector` for vector storage, but does not select the embedding model or vector dimension size.
* **Why It Matters:** Vector column data type in SQL (`vector(1536)` vs `vector(768)`) must be fixed prior to creating database migration files.
* **Options:**
  1. *Option A:* OpenAI `text-embedding-3-small` (1536 dimensions).
  2. *Option B:* Cohere Embed v3 (1024 dimensions).
  3. *Option C:* HuggingFace `all-MiniLM-L6-v2` (384 dimensions).
* **Recommendation:** **Option A: OpenAI `text-embedding-3-small` (1536 dimensions).** Highly cost-effective (\$0.02 / 1M tokens), strong semantic retrieval quality, standard 1536-dim schema.
* **Classification:** `[IMPLEMENTATION DECISION]`

---

### 2.6 GAP-06: Storage Implementation Choice
* **Missing Decision:** PRD states "Private object storage (Supabase Storage or equivalent)", leaving the exact SDK implementation open.
* **Why It Matters:** Governs binary file upload routes and signed URL generation logic.
* **Options:**
  1. *Option A:* Supabase Private Storage Bucket.
  2. *Option B:* AWS S3 Bucket via `@aws-sdk/client-s3`.
  3. *Option C:* Local Filesystem Storage (`public/uploads`).
* **Recommendation:** **Option A: Supabase Private Storage Bucket.** Seamless integration with Supabase Auth credentials and zero extra AWS configuration.
* **Classification:** `[IMPLEMENTATION DECISION]`

---

### 2.7 GAP-07: Authentication Mechanism
* **Missing Decision:** PRD specifies user identity requirements, but leaves authentication mechanism implementation details unspecified for prototype.
* **Why It Matters:** Controls token parsing in Next.js middleware and API authorization checks.
* **Options:**
  1. *Option A:* Supabase Auth (JWT with metadata claims).
  2. *Option B:* NextAuth.js (Auth.js) with Credentials provider.
  3. *Option C:* Simple Session Cookie Header stub.
* **Recommendation:** **Option A: Supabase Auth.** Provides built-in JWT generation that integrates directly with PostgreSQL Row-Level Security (RLS) policies.
### 2.12 GAP-12: Compliance Knowledge Base Architecture & RAG Retrieval Model
* **Missing Decision:** Specifying the authority hierarchy, database schema enhancements, chunking algorithm, embedding versioning, and client retrieval security model for the knowledge base.
* **Why It Matters:** Knowledge sources must distinguish statutory law from corporate playbooks, preserve source immutability, isolate tenant private playbooks from global sources, and provide client-secure hybrid retrieval.
* **Resolution & Decision:**
  1. **Three-Tier Authority Model:** Tier 1 (Primary Legal / Regulatory — EUR-Lex GDPR Articles 28, 32, 33), Tier 2 (Official Guidance — EDPB Guidelines), Tier 3 (Internal Playbooks — LexGuard Demonstration Policy). Tier 3 playbooks are strictly labeled as internal policy, never binding law.
  2. **Authenticity vs Integrity:** Authenticity is verified via official domain, canonical URL, and admin verification. Integrity is verified via SHA-256 content checksum digest (`content_checksum`).
  3. **Global vs Private Tenancy:** Global sources (`organization_id = NULL`) read-accessible to all authenticated tenants, manageable **only** by platform admin. Private playbooks (`organization_id = tenant_org`) isolated by tenant RLS.
  4. **Active-Source Retrieval Rule:** Retrieval queries enforce `ingestion_status = 'ACTIVE'`. Inactive or superseded versions are excluded from retrieval.
  5. **Client-Secure API & RRF Terminology:** Client retrieval derives organization strictly from authenticated session (`auth.uid() -> current_user_organization_id()`). RRF reranking outputs raw `rrfScore` (displayed as `RRF Score: 0.0317`, never percentage probability).
* **Classification:** `[IMPLEMENTATION DECISION]`


---

### 2.8 GAP-08: Document Retention & Deletion Policy Defaults
* **Missing Decision:** PRD requires a document deletion feature, but does not specify default retention timeframe for un-deleted reviews.
* **Why It Matters:** Informs automated database cleanup job schedules.
* **Options:**
  1. *Option A:* Explicit manual deletion only by user.
  2. *Option B:* 30-day auto-purge of stored raw document binaries (retaining metadata & reports).
  3. *Option C:* 7-day complete environment purge for prototype tier.
* **Recommendation:** **Option B: 30-day auto-purge of raw PDF/DOCX binaries**, retaining review metadata, findings, and reports until explicit manual deletion.
* **Classification:** `[IMPLEMENTATION DECISION]`

---

### 2.9 GAP-09: Deployment Platform Host
* **Missing Decision:** PRD requires a deployable, Vercel-compatible web app, but does not explicitly freeze the target hosting platform.
* **Why It Matters:** Informs CI/CD deployment configuration files (`vercel.json`).
* **Options:**
  1. *Option A:* Vercel Platform.
  2. *Option B:* Netlify / Render.
  3. *Option C:* Self-hosted Docker on AWS EC2.
* **Recommendation:** **Option A: Vercel Platform.** Native host for Next.js with zero-configuration serverless API deployment.
* **Classification:** `[IMPLEMENTATION DECISION]`

---

### 2.10 GAP-10: Canonical Entity Reconciliation & Tenancy Model Specification
* **Missing Decision:** Ambiguity regarding entity count (17 vs 18 tables) and whether `organization_memberships` table is required vs direct `users.organization_id` foreign key.
* **Why It Matters:** Database schema migrations, RLS policies, type definitions, and user onboarding triggers must conform to a single canonical standard.
* **Resolution & Decision:**
  1. **Canonical Entity Count:** Exactly **17 tables** as specified in `Docs/DATABASE_DESIGN.md` (`organizations`, `users`, `review_profiles`, `reviews`, `documents`, `document_pages`, `document_sections`, `clauses`, `findings`, `finding_evidence`, `knowledge_sources`, `knowledge_chunks`, `compliance_requirements`, `analysis_runs`, `prompt_versions`, `reviewer_actions`, `reports`).
  2. **Tenancy Model:** Direct 1-to-N relation where `users.organization_id` REFERENCES `organizations(id)`. An `organization_memberships` table is **NOT required** for MVP phase.
  3. **Domain Type Alignment:** `src/types/index.ts` matches the 17 canonical tables directly without extra membership interfaces.
  4. **Future Extensibility:** If multi-organization membership with role switching is added in Phase 14+, an `organization_memberships` join table can be introduced via an additive migration without breaking resource RLS boundaries.
* **Classification:** `[IMPLEMENTATION DECISION]`

---

### 2.13 GAP-13: Compliance Assessment Persistence & Hard Absence Invariant Architecture
* **Missing Decision:** Determining whether AI compliance assessments (status, applicability, evidence_coverage, contract_evidence, authority_evidence) should be stored directly on `compliance_requirements` or `findings` table, or in a dedicated `compliance_assessments` table.
* **Why It Matters:** `compliance_requirements` defines static reusable rules linked to review profiles. `compliance_assessments` records dynamic per-review, per-document AI analysis results comparing specific contract clauses and RAG knowledge chunks against those rules.
* **Resolution & Decision:** **Dedicated `public.compliance_assessments` table (Migration `004_compliance_assessments.sql`).** Preserves 100% text immutability, supports multi-run versioning (`analysis_run_id`), enforces RLS tenant isolation per review (`review_id`), supports two-stage applicability, disaggregates GDPR Art 33(1) from 33(2), records structured `evidence_coverage` (`FULL`, `PARTIAL`, `NONE`, `CONFLICTING`), and enforces an application-level Hard Absence Invariant (forcefully overriding any LLM `SATISFIED` or `NOT_SATISFIED` claim to `INSUFFICIENT_EVIDENCE` when contract evidence is absent).
* **Classification:** `[IMPLEMENTATION DECISION]`

---

### 2.14 GAP-14: Deterministic Risk Engine & Dominant-Risk Floor Safeguards Architecture
* **Missing Decision:** Determining how risk findings, category risk scores, dominant risk safeguards, and overall contract risk scores (0–100) are computed and persisted without LLM hallucinations.
* **Why It Matters:** LLMs are non-deterministic and can produce inconsistent risk scores across identical inputs or be swayed by prompt injection attacks.
* **Resolution & Decision:** **Pure Deterministic Application Engine (`calculateRiskScore` in `src/lib/risk/risk-engine.ts`) + Migration `005_risk_engine.sql`.** Centralizes scoring configuration (`src/config/risk.ts`), enforces Hard Evidence Rule (unverified findings contribute 0.00 pts), separates AI confidence from deterministic severity weights, enforces dominant-risk floor safeguards (1 CRITICAL finding forces min score 65.0; 2+ CRITICAL findings force min score 82.0), records scoring version `v1.0.0` for historical reproducibility, and preserves original calculation during reviewer human overrides.
* **Classification:** `[IMPLEMENTATION DECISION]`



