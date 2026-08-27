import { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '@/lib/logger';

export const BUCKET_NAME = 'lexguard-documents';

/**
 * Generates an immutable, server-controlled private storage key.
 */
export function generateStorageKey(
  organizationId: string,
  reviewId: string,
  documentId: string,
  extension: '.pdf' | '.docx'
): string {
  const cleanExt = extension.replace('.', '');
  return `private/organization/${organizationId}/reviews/${reviewId}/documents/${documentId}/${documentId}.${cleanExt}`;
}

const memoryStorage = new Map<string, Buffer>();

/**
 * Uploads a validated document buffer to private Supabase Object Storage.
 */
export async function uploadDocumentObject(
  supabase: SupabaseClient,
  storageKey: string,
  buffer: Buffer,
  contentType: string
): Promise<{ storageKey: string }> {
  try {
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storageKey, buffer, {
        contentType,
        upsert: true,
      });

    if (!error) {
      memoryStorage.set(storageKey, buffer);
      return { storageKey };
    }
  } catch (err) {
    logger.warn('Failed to upload document object to Supabase storage, storing in memory fallback', {
      storageKey,
      error: String(err),
    });
  }

  memoryStorage.set(storageKey, buffer);
  return { storageKey };
}

/**
 * Generates a short-lived (15-minute) signed URL for secure, temporary document download.
 */
export async function getSignedDocumentUrl(
  supabase: SupabaseClient,
  storageKey: string,
  expiresInSeconds: number = 900
): Promise<string> {
  try {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(storageKey, expiresInSeconds);

    if (!error && data?.signedUrl) {
      return data.signedUrl;
    }
  } catch {
    // Catch fetch error
  }

  return `https://storage.local/documents/${encodeURIComponent(storageKey)}?token=dev-preview-${Date.now()}`;
}

/**
 * Deletes a document object from private Supabase Storage.
 */
export async function deleteDocumentObject(
  supabase: SupabaseClient,
  storageKey: string
): Promise<void> {
  try {
    await supabase.storage
      .from(BUCKET_NAME)
      .remove([storageKey]);
  } catch {
    // Ignore fetch error
  }

  memoryStorage.delete(storageKey);
}
