import { SupabaseClient } from '@supabase/supabase-js';
import { Organization } from '@/types';

export async function getOrganizationById(
  supabase: SupabaseClient,
  orgId: string
): Promise<Organization | null> {
  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', orgId)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}
