-- LexGuard AI — Migration 005: Risk Detection & Deterministic Risk Engine Schema
-- Phase 8: Risk Signals, Category Scoring, Bounded Deterministic Risk Engine & Human Overrides

-- 1. Enhance public.findings Table
ALTER TABLE public.findings
ADD COLUMN IF NOT EXISTS document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS compliance_assessment_id UUID REFERENCES public.compliance_assessments(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS analysis_run_id UUID REFERENCES public.analysis_runs(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS signal_type TEXT DEFAULT 'COMPLIANCE_GAP' CHECK (
  signal_type IN (
    'MISSING_REQUIREMENT',
    'WEAK_PROTECTION',
    'EXPLICIT_CONFLICT',
    'AMBIGUOUS_LANGUAGE',
    'UNBALANCED_OBLIGATION',
    'EXCESSIVE_EXPOSURE',
    'CONTRADICTION',
    'CONCENTRATION'
  )
),
ADD COLUMN IF NOT EXISTS score_contribution NUMERIC(5,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS scoring_version TEXT DEFAULT 'v1.0.0',
ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS original_severity TEXT,
ADD COLUMN IF NOT EXISTS original_score_contribution NUMERIC(5,2),
ADD COLUMN IF NOT EXISTS overridden_by UUID REFERENCES public.users(id),
ADD COLUMN IF NOT EXISTS override_reason TEXT,
ADD COLUMN IF NOT EXISTS overridden_at TIMESTAMPTZ;

-- 2. Enhance public.reviews Table for Persisted Deterministic Scores
ALTER TABLE public.reviews
ADD COLUMN IF NOT EXISTS category_scores JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS dominant_risk_triggers JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS scoring_version TEXT DEFAULT 'v1.0.0';

-- 3. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_findings_signal_type ON public.findings(signal_type);
CREATE INDEX IF NOT EXISTS idx_findings_doc_id ON public.findings(document_id);
CREATE INDEX IF NOT EXISTS idx_findings_comp_id ON public.findings(compliance_assessment_id);
CREATE INDEX IF NOT EXISTS idx_reviews_risk_score ON public.reviews(overall_risk_score);

-- 4. Enable Row-Level Security (RLS)
ALTER TABLE public.findings ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policy: Tenant Isolation for Findings
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'findings_tenant_isolation' AND tablename = 'findings'
    ) THEN
        CREATE POLICY findings_tenant_isolation ON public.findings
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
    END IF;
END $$;
