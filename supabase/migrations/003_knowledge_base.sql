-- LexGuard AI — Migration 003: Compliance Knowledge Base & Hybrid RAG Indexing

-- 1. Enhance knowledge_sources Table
ALTER TABLE public.knowledge_sources
    ADD COLUMN IF NOT EXISTS authority_tier TEXT NOT NULL DEFAULT 'TIER_1' CHECK (authority_tier IN ('TIER_1', 'TIER_2', 'TIER_3')),
    ADD COLUMN IF NOT EXISTS content_checksum TEXT,
    ADD COLUMN IF NOT EXISTS ingestion_status TEXT DEFAULT 'ACTIVE' CHECK (ingestion_status IN ('DISCOVERED', 'VERIFIED', 'INGESTED', 'ACTIVE', 'SUPERSEDED', 'ARCHIVED')),
    ADD COLUMN IF NOT EXISTS chunk_count INT DEFAULT 0;

-- 2. Enhance knowledge_chunks Table
ALTER TABLE public.knowledge_chunks
    ADD COLUMN IF NOT EXISTS embedding_model TEXT NOT NULL DEFAULT 'text-embedding-3-small',
    ADD COLUMN IF NOT EXISTS embedding_dimension INT NOT NULL DEFAULT 1536,
    ADD COLUMN IF NOT EXISTS embedding_version TEXT NOT NULL DEFAULT 'v1',
    ADD COLUMN IF NOT EXISTS chunk_sequence INT NOT NULL DEFAULT 1;

-- 3. Create Vector & Lexical Indexes
CREATE INDEX IF NOT EXISTS idx_chunks_embedding_hnsw 
    ON public.knowledge_chunks 
    USING hnsw (embedding vector_cosine_ops);

CREATE INDEX IF NOT EXISTS idx_chunks_tsvector 
    ON public.knowledge_chunks 
    USING GIN(tsv_content);

-- 4. Row-Level Security Policies for Read Access
ALTER TABLE public.knowledge_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_chunks ENABLE ROW LEVEL SECURITY;

-- Drop existing generic policies if present
DROP POLICY IF EXISTS knowledge_sources_tenant_isolation ON public.knowledge_sources;
DROP POLICY IF EXISTS knowledge_chunks_tenant_isolation ON public.knowledge_chunks;

CREATE POLICY knowledge_sources_tenant_read ON public.knowledge_sources
    FOR SELECT
    USING (
        (organization_id IS NULL OR organization_id = current_user_organization_id())
        AND ingestion_status = 'ACTIVE'
    );

CREATE POLICY knowledge_chunks_tenant_read ON public.knowledge_chunks
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.knowledge_sources ks
            WHERE ks.id = knowledge_chunks.source_id
            AND (ks.organization_id IS NULL OR ks.organization_id = current_user_organization_id())
            AND ks.ingestion_status = 'ACTIVE'
        )
    );

-- 5. Fine-Grained Administrative Write RLS Policies
CREATE POLICY knowledge_sources_global_insert ON public.knowledge_sources
    FOR INSERT
    WITH CHECK (
        organization_id IS NULL 
        AND EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'ADMIN')
    );

CREATE POLICY knowledge_sources_global_update ON public.knowledge_sources
    FOR UPDATE
    USING (
        organization_id IS NULL 
        AND EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'ADMIN')
    );

CREATE POLICY knowledge_sources_private_insert ON public.knowledge_sources
    FOR INSERT
    WITH CHECK (
        organization_id = current_user_organization_id()
        AND EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'ADMIN')
    );

CREATE POLICY knowledge_sources_private_update ON public.knowledge_sources
    FOR UPDATE
    USING (
        organization_id = current_user_organization_id()
        AND EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'ADMIN')
    );
