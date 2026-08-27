-- =====================================================================
-- LexGuard AI — Database Migration 003: Automated Auth & User Provisioning
-- =====================================================================

-- Idempotent Trigger Function to auto-create user profile and tenant organization upon signup
CREATE OR REPLACE FUNCTION public.handle_new_user_signup()
RETURNS TRIGGER AS $$
DECLARE
    new_org_id UUID;
    org_name TEXT;
    org_slug TEXT;
BEGIN
    -- Determine default organization name and unique slug
    org_name := COALESCE(NEW.raw_user_meta_data->>'full_name', SPLIT_PART(NEW.email, '@', 1)) || ' Organization';
    org_slug := 'org-' || SUBSTRING(MD5(NEW.id::text || NOW()::text) FROM 1 FOR 12);

    -- Create new tenant organization
    INSERT INTO public.organizations (name, slug)
    VALUES (org_name, org_slug)
    RETURNING id INTO new_org_id;

    -- Provision public.users profile linked to new tenant organization
    INSERT INTO public.users (id, organization_id, email, full_name, role)
    VALUES (
        NEW.id,
        new_org_id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', SPLIT_PART(NEW.email, '@', 1)),
        'LEGAL_REVIEWER'
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger to auth.users table
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_signup();
