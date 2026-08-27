import { createBrowserClient } from '@supabase/ssr';
import { env } from '@/config/env';
import { Database } from '@/types/supabase';

/**
 * Creates a Supabase client for Client Components / Browser execution.
 */
export function createClient() {
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
