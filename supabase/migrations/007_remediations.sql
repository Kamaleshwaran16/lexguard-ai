-- Migration 007: AI Remediation Assistant Schema & RLS

CREATE TABLE IF NOT EXISTS public.remediations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    finding_id UUID NOT NULL REFERENCES public.findings(id) ON DELETE CASCADE,
    compliance_assessment_id UUID REFERENCES public.compliance_assessments(id) ON DELETE SET NULL,
    review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    document_id UUID REFERENCES public.documents(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    remediation_type TEXT NOT NULL CHECK (remediation_type IN (
      'ADD_MISSING_LANGUAGE', 'STRENGTHEN_EXISTING_LANGUAGE', 'CLARIFY_AMBIGUITY',
      'REMOVE_CONFLICT', 'REBALANCE_OBLIGATION', 'LIMIT_EXPOSURE',
      'ADD_PROCEDURAL_CONTROL', 'REVIEW_WITH_COUNSEL'
    )),
    issue_summary TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    suggested_language TEXT,
    rationale TEXT NOT NULL,
    cited_clause_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    cited_authority_chunk_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    confidence NUMERIC(3,2) NOT NULL CHECK (confidence >= 0.00 AND confidence <= 1.00),
    caveats JSONB NOT NULL DEFAULT '[]'::jsonb,
    provider TEXT NOT NULL DEFAULT 'OPENAI',
    model_name TEXT NOT NULL DEFAULT 'gpt-4o',
    prompt_version TEXT NOT NULL DEFAULT 'v1.0.0-remediation',
    analysis_run_id UUID REFERENCES public.analysis_runs(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'REVIEWED', 'ACCEPTED', 'REJECTED', 'NEEDS_REVISION')),
    reviewer_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    reviewer_comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.remediations ENABLE ROW LEVEL SECURITY;

-- Tenant Isolation RLS Policy
CREATE POLICY remediations_tenant_isolation ON public.remediations
  FOR ALL
  USING (
    organization_id IN (
      SELECT organization_id FROM public.users WHERE id = auth.uid()
    )
  );

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_remediations_finding ON public.remediations(finding_id);
CREATE INDEX IF NOT EXISTS idx_remediations_review ON public.remediations(review_id);
CREATE INDEX IF NOT EXISTS idx_remediations_org ON public.remediations(organization_id);
