import { SupabaseClient } from '@supabase/supabase-js';
import { getCurrentUserProfile } from '@/lib/db/users';
import { getDocumentById } from '@/lib/db/documents';
import { getReviewById } from '@/lib/db/reviews';
import { AuthorizationError, NotFoundError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { BUCKET_NAME } from '@/lib/documents/storage';
import { Document } from '@/types';

export interface RetrievedDocumentSource {
  document: Document;
  buffer: Buffer;
  organizationId: string;
}

/**
 * Securely retrieves an uploaded source document binary from private Supabase Storage.
 * Verifies session authentication, tenant organization boundaries, and review ownership.
 */
export async function retrieveSourceDocumentBuffer(
  supabase: SupabaseClient,
  documentId: string
): Promise<RetrievedDocumentSource> {
  // 1. Authenticate user & resolve tenant organization
  const userProfile = await getCurrentUserProfile(supabase);
  if (!userProfile) {
    throw new AuthorizationError('Authentication required to retrieve source document.');
  }

  // 2. Fetch document record (subject to RLS)
  const doc = await getDocumentById(supabase, documentId);

  // 3. Verify review ownership & tenant match
  const review = await getReviewById(supabase, doc.reviewId);
  if (review.organizationId !== userProfile.organization.id) {
    logger.warn('Cross-tenant document access blocked', {
      documentId,
      userOrg: userProfile.organization.id,
      reviewOrg: review.organizationId,
    });
    throw new AuthorizationError('Unauthorized: Document belongs to a different organization.');
  }

  // 4. Download binary buffer from private storage
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .download(doc.storageKey);

  if (error || !data) {
    logger.error('Failed to download source document from private storage', error, {
      documentId,
      storageKey: doc.storageKey,
    });
    throw new NotFoundError('Storage Document Object', doc.storageKey);
  }

  const arrayBuffer = await data.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  return {
    document: doc,
    buffer,
    organizationId: userProfile.organization.id,
  };
}
