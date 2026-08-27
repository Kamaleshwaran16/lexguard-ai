import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { env } from '@/config/env';

/**
 * Server-only Supabase Admin Client using SUPABASE_SERVICE_ROLE_KEY.
 * 
 * STRICT WARNING: NEVER import or execute this file in Client Components.
 * This client bypasses Row-Level Security (RLS) for system background operations.
 */
export function createAdminClient() {
  if (typeof window !== 'undefined') {
    throw new Error('FATAL SECURITY VIOLATION: Admin client invoked in client/browser context!');
  }

  return createSupabaseClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
