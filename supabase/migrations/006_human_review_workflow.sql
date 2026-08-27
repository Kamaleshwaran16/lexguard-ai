-- Migration 006: Human Review & Decision Workflow Enhancements

-- 1. Enhance public.reviews status check to support 'REOPENED'
ALTER TABLE public.reviews DROP CONSTRAINT IF EXISTS reviews_status_check;
ALTER TABLE public.reviews ADD CONSTRAINT reviews_status_check
  CHECK (status IN ('DRAFT', 'UPLOADING', 'PROCESSING', 'ANALYZED', 'IN_REVIEW', 'COMPLETED', 'FAILED', 'REOPENED'));

-- 2. Enhance public.reviewer_actions to support compliance assessments, review-level actions, and organizations
ALTER TABLE public.reviewer_actions ALTER COLUMN finding_id DROP NOT NULL;
ALTER TABLE public.reviewer_actions ADD COLUMN IF NOT EXISTS review_id UUID REFERENCES public.reviews(id) ON DELETE CASCADE;
ALTER TABLE public.reviewer_actions ADD COLUMN IF NOT EXISTS compliance_assessment_id UUID REFERENCES public.compliance_assessments(id) ON DELETE CASCADE;
ALTER TABLE public.reviewer_actions ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;

-- 3. Update action check constraint on reviewer_actions
ALTER TABLE public.reviewer_actions DROP CONSTRAINT IF EXISTS reviewer_actions_action_check;
ALTER TABLE public.reviewer_actions ADD CONSTRAINT reviewer_actions_action_check
  CHECK (action IN ('CONFIRM', 'DISMISS', 'EDIT_SEVERITY', 'ADD_COMMENT', 'ESCALATE', 'REQUEST_REMEDIATION', 'FLAG', 'COMPLETE_REVIEW', 'REOPEN_REVIEW'));

-- 4. Add indexes for fast retrieval of review history
CREATE INDEX IF NOT EXISTS idx_actions_review ON public.reviewer_actions(review_id);
CREATE INDEX IF NOT EXISTS idx_actions_compliance ON public.reviewer_actions(compliance_assessment_id);
