-- =====================================================================
-- LexGuard AI — Database Migration 002: Row-Level Security (RLS) Policies
-- =====================================================================

-- Helper function to safely fetch current authenticated user's organization_id
CREATE OR REPLACE FUNCTION public.current_user_organization_id()
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT organization_id 
    FROM public.users 
    WHERE id = auth.uid()
    LIMIT 1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ENABLE RLS ON ALL TENANT-OWNED TABLES
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clauses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finding_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviewer_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analysis_runs ENABLE ROW LEVEL SECURITY;

-- 1. Organizations RLS Policy
CREATE POLICY org_member_select ON public.organizations
    FOR SELECT USING (id = public.current_user_organization_id());

-- 2. Users RLS Policy
CREATE POLICY user_tenant_select ON public.users
    FOR SELECT USING (organization_id = public.current_user_organization_id());

CREATE POLICY user_tenant_update ON public.users
    FOR UPDATE USING (id = auth.uid());

-- 3. Review Profiles RLS Policy
CREATE POLICY profile_tenant_select ON public.review_profiles
    FOR SELECT USING (organization_id IS NULL OR organization_id = public.current_user_organization_id());

-- 4. Reviews RLS Policy
CREATE POLICY review_tenant_select ON public.reviews
    FOR SELECT USING (organization_id = public.current_user_organization_id());

CREATE POLICY review_tenant_insert ON public.reviews
    FOR INSERT WITH CHECK (organization_id = public.current_user_organization_id());

CREATE POLICY review_tenant_update ON public.reviews
    FOR UPDATE USING (organization_id = public.current_user_organization_id());

CREATE POLICY review_tenant_delete ON public.reviews
    FOR DELETE USING (organization_id = public.current_user_organization_id());

-- 5. Documents RLS Policy (Via Parent Review Join)
CREATE POLICY doc_tenant_select ON public.documents
    FOR SELECT USING (
        review_id IN (SELECT id FROM public.reviews WHERE organization_id = public.current_user_organization_id())
    );

CREATE POLICY doc_tenant_insert ON public.documents
    FOR INSERT WITH CHECK (
        review_id IN (SELECT id FROM public.reviews WHERE organization_id = public.current_user_organization_id())
    );

CREATE POLICY doc_tenant_delete ON public.documents
    FOR DELETE USING (
        review_id IN (SELECT id FROM public.reviews WHERE organization_id = public.current_user_organization_id())
    );

-- 6. Document Pages RLS Policy
CREATE POLICY doc_pages_tenant_select ON public.document_pages
    FOR SELECT USING (
        document_id IN (
            SELECT d.id FROM public.documents d
            JOIN public.reviews r ON d.review_id = r.id
            WHERE r.organization_id = public.current_user_organization_id()
        )
    );

-- 7. Document Sections RLS Policy
CREATE POLICY doc_sections_tenant_select ON public.document_sections
    FOR SELECT USING (
        document_id IN (
            SELECT d.id FROM public.documents d
            JOIN public.reviews r ON d.review_id = r.id
            WHERE r.organization_id = public.current_user_organization_id()
        )
    );

-- 8. Clauses RLS Policy
CREATE POLICY clauses_tenant_select ON public.clauses
    FOR SELECT USING (
        document_id IN (
            SELECT d.id FROM public.documents d
            JOIN public.reviews r ON d.review_id = r.id
            WHERE r.organization_id = public.current_user_organization_id()
        )
    );

-- 9. Findings RLS Policy
CREATE POLICY finding_tenant_select ON public.findings
    FOR SELECT USING (
        review_id IN (SELECT id FROM public.reviews WHERE organization_id = public.current_user_organization_id())
    );

CREATE POLICY finding_tenant_update ON public.findings
    FOR UPDATE USING (
        review_id IN (SELECT id FROM public.reviews WHERE organization_id = public.current_user_organization_id())
    );

-- 10. Finding Evidence RLS Policy
CREATE POLICY evidence_tenant_select ON public.finding_evidence
    FOR SELECT USING (
        finding_id IN (
            SELECT f.id FROM public.findings f
            JOIN public.reviews r ON f.review_id = r.id
            WHERE r.organization_id = public.current_user_organization_id()
        )
    );

-- 11. Reviewer Actions RLS Policy
CREATE POLICY action_tenant_select ON public.reviewer_actions
    FOR SELECT USING (
        finding_id IN (
            SELECT f.id FROM public.findings f
            JOIN public.reviews r ON f.review_id = r.id
            WHERE r.organization_id = public.current_user_organization_id()
        )
    );

CREATE POLICY action_tenant_insert ON public.reviewer_actions
    FOR INSERT WITH CHECK (
        user_id = auth.uid() AND
        finding_id IN (
            SELECT f.id FROM public.findings f
            JOIN public.reviews r ON f.review_id = r.id
            WHERE r.organization_id = public.current_user_organization_id()
        )
    );

-- 12. Reports RLS Policy
CREATE POLICY report_tenant_select ON public.reports
    FOR SELECT USING (
        review_id IN (SELECT id FROM public.reviews WHERE organization_id = public.current_user_organization_id())
    );

CREATE POLICY report_tenant_insert ON public.reports
    FOR INSERT WITH CHECK (
        review_id IN (SELECT id FROM public.reviews WHERE organization_id = public.current_user_organization_id())
    );

-- 13. Analysis Runs RLS Policy
CREATE POLICY runs_tenant_select ON public.analysis_runs
    FOR SELECT USING (
        review_id IN (SELECT id FROM public.reviews WHERE organization_id = public.current_user_organization_id())
    );
