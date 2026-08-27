-- LexGuard AI — Migration 004: Compliance Assessments & Requirements Schema Enhancements
-- Phase 7: Evidence-Grounded Compliance Analysis Engine

-- 1. Enhance Knowledge Sources / Requirements Table
ALTER TABLE public.compliance_requirements
ADD COLUMN IF NOT EXISTS authority_tier TEXT DEFAULT 'TIER_1' CHECK (authority_tier IN ('TIER_1', 'TIER_2', 'TIER_3')),
ADD COLUMN IF NOT EXISTS title TEXT,
ADD COLUMN IF NOT EXISTS jurisdiction TEXT DEFAULT 'EU-GDPR',
ADD COLUMN IF NOT EXISTS section_reference TEXT,
ADD COLUMN IF NOT EXISTS required_elements JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS disqualifying_patterns JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS expected_evidence_characteristics JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- 2. Create public.compliance_assessments Table
CREATE TABLE IF NOT EXISTS public.compliance_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    requirement_id UUID NOT NULL REFERENCES public.compliance_requirements(id),
    analysis_run_id UUID REFERENCES public.analysis_runs(id),
    status TEXT NOT NULL CHECK (status IN ('SATISFIED', 'PARTIALLY_SATISFIED', 'NOT_SATISFIED', 'NOT_APPLICABLE', 'INSUFFICIENT_EVIDENCE')),
    applicability TEXT NOT NULL DEFAULT 'APPLICABLE' CHECK (applicability IN ('APPLICABLE', 'NOT_APPLICABLE', 'INSUFFICIENT_CONTEXT')),
    evidence_coverage TEXT NOT NULL DEFAULT 'NONE' CHECK (evidence_coverage IN ('FULL', 'PARTIAL', 'NONE', 'CONFLICTING')),
    confidence NUMERIC(3,2) NOT NULL CHECK (confidence >= 0.00 AND confidence <= 1.00),
    rationale TEXT NOT NULL,
    contract_evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    authority_evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
    missing_elements JSONB NOT NULL DEFAULT '[]'::jsonb,
    uncertainties JSONB NOT NULL DEFAULT '[]'::jsonb,
    human_status TEXT NOT NULL DEFAULT 'UNREVIEWED' CHECK (human_status IN ('UNREVIEWED', 'CONFIRMED', 'DISMISSED', 'FLAGGED')),
    reviewer_comment TEXT,
    reviewer_id UUID REFERENCES public.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_review_requirement_run UNIQUE (review_id, requirement_id, analysis_run_id)
);

-- 3. Create Performance Indexes
CREATE INDEX IF NOT EXISTS idx_assessments_review_id ON public.compliance_assessments(review_id);
CREATE INDEX IF NOT EXISTS idx_assessments_status ON public.compliance_assessments(status);
CREATE INDEX IF NOT EXISTS idx_assessments_req_id ON public.compliance_assessments(requirement_id);
CREATE INDEX IF NOT EXISTS idx_comp_req_active ON public.compliance_requirements(is_active);

-- 4. Enable Row-Level Security (RLS)
ALTER TABLE public.compliance_assessments ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policy: Tenant Isolation for Compliance Assessments
CREATE POLICY compliance_assessments_tenant_isolation ON public.compliance_assessments
    FOR ALL
    USING (
        review_id IN (
            SELECT id FROM public.reviews 
            WHERE organization_id = (auth.jwt() ->> 'organization_id')::uuid
        )
    )
    WITH CHECK (
        review_id IN (
            SELECT id FROM public.reviews 
            WHERE organization_id = (auth.jwt() ->> 'organization_id')::uuid
        )
    );
