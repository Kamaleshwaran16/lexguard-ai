-- =====================================================================
-- LexGuard AI — Database Migration 001: Core Relational & Vector Schema
-- =====================================================================

-- Enable pgvector Extension for semantic knowledge base embeddings
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Organizations (Tenant Boundary)
CREATE TABLE IF NOT EXISTS public.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Users (Application User Metadata bound to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'LEGAL_REVIEWER' CHECK (role IN ('ADMIN', 'LEGAL_REVIEWER', 'PROCUREMENT_MANAGER', 'AUDITOR')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Review Profiles (Versioned Configurations)
CREATE TABLE IF NOT EXISTS public.review_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '1.0.0',
    contract_type TEXT NOT NULL,
    jurisdiction TEXT NOT NULL,
    review_domains JSONB NOT NULL DEFAULT '[]'::jsonb,
    required_clauses JSONB NOT NULL DEFAULT '[]'::jsonb,
    severity_policy JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Reviews (Root Container for Contract Analysis)
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    profile_id UUID NOT NULL REFERENCES public.review_profiles(id) ON DELETE RESTRICT,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'UPLOADING', 'PROCESSING', 'ANALYZED', 'IN_REVIEW', 'COMPLETED', 'FAILED')),
    overall_risk_score NUMERIC(5,2) CHECK (overall_risk_score >= 0.00 AND overall_risk_score <= 100.00),
    risk_band TEXT CHECK (risk_band IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 5. Documents (Uploaded Contract Artifact Metadata)
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    file_size_bytes INT NOT NULL CHECK (file_size_bytes > 0),
    content_type TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    sha256_checksum TEXT NOT NULL,
    page_count INT,
    language TEXT NOT NULL DEFAULT 'en',
    processing_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (processing_status IN ('PENDING', 'EXTRACTED', 'FAILED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Document Pages (Page-Level Extraction)
CREATE TABLE IF NOT EXISTS public.document_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    page_number INT NOT NULL CHECK (page_number > 0),
    raw_text TEXT NOT NULL,
    character_count INT NOT NULL,
    CONSTRAINT unique_doc_page UNIQUE (document_id, page_number)
);

-- 7. Document Sections (Structural Hierarchy)
CREATE TABLE IF NOT EXISTS public.document_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    section_number TEXT,
    heading_title TEXT NOT NULL,
    sequence_order INT NOT NULL
);

-- 8. Clauses (Atomic Contractual Text Units)
CREATE TABLE IF NOT EXISTS public.clauses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID NOT NULL REFERENCES public.document_sections(id) ON DELETE CASCADE,
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    stable_clause_id TEXT NOT NULL,
    raw_text TEXT NOT NULL,
    page_start INT NOT NULL,
    page_end INT NOT NULL,
    classified_category TEXT,
    classification_confidence NUMERIC(3,2) CHECK (classification_confidence >= 0.00 AND classification_confidence <= 1.00),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Knowledge Sources (Approved Regulatory Baseline)
CREATE TABLE IF NOT EXISTS public.knowledge_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    authority TEXT NOT NULL,
    jurisdiction TEXT NOT NULL,
    document_type TEXT NOT NULL,
    version TEXT NOT NULL,
    effective_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DRAFT', 'DEPRECATED')),
    canonical_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Knowledge Chunks (Retrievable Vector Segments)
CREATE TABLE IF NOT EXISTS public.knowledge_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id UUID NOT NULL REFERENCES public.knowledge_sources(id) ON DELETE CASCADE,
    section_reference TEXT NOT NULL,
    chunk_text TEXT NOT NULL,
    embedding vector(1536),
    tsv_content tsvector,
    token_count INT NOT NULL
);

-- 11. Compliance Requirements
CREATE TABLE IF NOT EXISTS public.compliance_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.review_profiles(id) ON DELETE CASCADE,
    source_id UUID NOT NULL REFERENCES public.knowledge_sources(id) ON DELETE RESTRICT,
    requirement_code TEXT NOT NULL,
    description TEXT NOT NULL,
    mandatory BOOLEAN NOT NULL DEFAULT TRUE,
    target_clause_categories JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- 12. Findings (AI Observations & Risk Surface)
CREATE TABLE IF NOT EXISTS public.findings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    primary_clause_id UUID REFERENCES public.clauses(id) ON DELETE SET NULL,
    category TEXT NOT NULL,
    issue_type TEXT NOT NULL CHECK (issue_type IN ('missing_clause', 'weak_clause', 'ambiguous_clause', 'conflict', 'exposure', 'compliance_gap', 'unusual_provision')),
    severity TEXT NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFORMATIONAL')),
    confidence NUMERIC(3,2) NOT NULL CHECK (confidence >= 0.00 AND confidence <= 1.00),
    finding_statement TEXT NOT NULL,
    rationale TEXT NOT NULL,
    recommendation TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'IN_REVIEW', 'CONFIRMED', 'DISMISSED', 'EDITED', 'ESCALATED')),
    remediation_draft TEXT,
    prioritization_score NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Finding Evidence (Traceability Graph)
CREATE TABLE IF NOT EXISTS public.finding_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    finding_id UUID NOT NULL REFERENCES public.findings(id) ON DELETE CASCADE,
    clause_id UUID REFERENCES public.clauses(id) ON DELETE CASCADE,
    knowledge_chunk_id UUID REFERENCES public.knowledge_chunks(id) ON DELETE CASCADE,
    evidence_type TEXT NOT NULL CHECK (evidence_type IN ('CONTRACT_EXCERPT', 'COMPLIANCE_SOURCE', 'PLAYBOOK_RULE')),
    page_number INT,
    excerpt TEXT NOT NULL,
    relevance_score NUMERIC(3,2)
);

-- 14. Analysis Runs (AI System Audit Run Metadata)
CREATE TABLE IF NOT EXISTS public.analysis_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    model_provider TEXT NOT NULL,
    model_name TEXT NOT NULL,
    prompt_version TEXT NOT NULL,
    knowledge_base_version TEXT NOT NULL,
    total_prompt_tokens INT,
    total_completion_tokens INT,
    estimated_cost_usd NUMERIC(8,4),
    execution_time_ms INT,
    status TEXT NOT NULL CHECK (status IN ('RUNNING', 'COMPLETED', 'FAILED')),
    error_log TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Prompt Versions (Prompt Template Registry)
CREATE TABLE IF NOT EXISTS public.prompt_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prompt_key TEXT NOT NULL,
    version TEXT NOT NULL,
    template_body TEXT NOT NULL,
    system_instruction TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_prompt_key_version UNIQUE (prompt_key, version)
);

-- 16. Reviewer Actions (Append-Only Human Review Audit Trail)
CREATE TABLE IF NOT EXISTS public.reviewer_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    finding_id UUID NOT NULL REFERENCES public.findings(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    action TEXT NOT NULL CHECK (action IN ('CONFIRM', 'DISMISS', 'EDIT_SEVERITY', 'ADD_COMMENT', 'ESCALATE', 'REQUEST_REMEDIATION')),
    previous_status TEXT,
    new_status TEXT NOT NULL,
    previous_severity TEXT,
    new_severity TEXT,
    reviewer_comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. Reports (Immutable Generated Review Artifacts)
CREATE TABLE IF NOT EXISTS public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    generated_by UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
    report_version TEXT NOT NULL DEFAULT '1.0',
    format TEXT NOT NULL CHECK (format IN ('PDF', 'DOCX', 'JSON')),
    storage_key TEXT NOT NULL,
    snapshot_data JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES FOR FREQUENT QUERY ACCESS PATTERNS
CREATE INDEX IF NOT EXISTS idx_users_org ON public.users(organization_id);
CREATE INDEX IF NOT EXISTS idx_reviews_org_status ON public.reviews(organization_id, status);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON public.reviews(created_by);
CREATE INDEX IF NOT EXISTS idx_documents_review ON public.documents(review_id);
CREATE INDEX IF NOT EXISTS idx_clauses_doc_category ON public.clauses(document_id, classified_category);
CREATE INDEX IF NOT EXISTS idx_findings_review_severity ON public.findings(review_id, severity);
CREATE INDEX IF NOT EXISTS idx_findings_status ON public.findings(status);
CREATE INDEX IF NOT EXISTS idx_evidence_finding ON public.finding_evidence(finding_id);
CREATE INDEX IF NOT EXISTS idx_actions_finding ON public.reviewer_actions(finding_id);
CREATE INDEX IF NOT EXISTS idx_actions_user ON public.reviewer_actions(user_id);
CREATE INDEX IF NOT EXISTS idx_chunks_tsvector ON public.knowledge_chunks USING GIN(tsv_content);
