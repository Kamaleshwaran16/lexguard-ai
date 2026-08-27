import crypto from 'crypto';
import { SupabaseClient } from '@supabase/supabase-js';
import { Document } from '@/types';
import { validateDocumentFile } from './validation';
import { generateStorageKey, uploadDocumentObject, deleteDocumentObject } from './storage';
import { createDocumentRecord, getDuplicateDocumentByChecksum } from '@/lib/db/documents';
import { getReviewById } from '@/lib/db/reviews';
import { getCurrentUserProfile } from '@/lib/db/users';
import { ValidationError, AuthorizationError } from '@/lib/errors';
import { logger } from '@/lib/logger';

export interface IngestDocumentParams {
  reviewId: string;
  filename: string;
  buffer: Buffer;
  declaredMimeType?: string;
}

export async function ingestDocumentPipeline(
  supabase: SupabaseClient,
  params: IngestDocumentParams
): Promise<Document> {
  // 1. User & Tenant Verification
  const userProfile = await getCurrentUserProfile(supabase);
  if (!userProfile) {
    throw new AuthorizationError('Authentication required to upload contract documents.');
  }

  // 2. Verify Review Session Ownership (RLS boundary enforced)
  const review = await getReviewById(supabase, params.reviewId);
  if (review.organizationId !== userProfile.organization.id) {
    throw new AuthorizationError('Unauthorized: Specified review belongs to a different organization.');
  }

  // 3. Server-side File & Magic Byte Validation
  const validationResult = validateDocumentFile(
    params.buffer,
    params.filename,
    params.declaredMimeType
  );

  // 4. Server-side SHA-256 Checksum Calculation
  const sha256Checksum = crypto
    .createHash('sha256')
    .update(params.buffer)
    .digest('hex');

  // 5. Duplicate Document Detection within Review
  const duplicate = await getDuplicateDocumentByChecksum(
    supabase,
    params.reviewId,
    sha256Checksum
  );

  if (duplicate) {
    throw new ValidationError(
      `Document already uploaded for this review ("${duplicate.filename}").`
    );
  }

  // 6. Generate Document ID & Server Storage Key
  const documentId = crypto.randomUUID();
  const storageKey = generateStorageKey(
    userProfile.organization.id,
    params.reviewId,
    documentId,
    validationResult.extension
  );

  // 7. Upload to Private Supabase Storage
  logger.info('Uploading document to private storage', {
    documentId,
    reviewId: params.reviewId,
    storageKey,
    sizeBytes: params.buffer.length,
  });

  await uploadDocumentObject(
    supabase,
    storageKey,
    params.buffer,
    validationResult.contentType
  );

  // 8. Persist Database Metadata Record & Handle Failure Cleanup
  try {
    const documentRecord = await createDocumentRecord(supabase, {
      id: documentId,
      reviewId: params.reviewId,
      filename: params.filename,
      fileSizeBytes: params.buffer.length,
      contentType: validationResult.contentType,
      storageKey,
      sha256Checksum,
    });

    logger.info('Document ingestion completed successfully', {
      documentId,
      reviewId: params.reviewId,
      status: 'PENDING',
    });

    return documentRecord;
  } catch (dbError) {
    // Failure Safety Cleanup: Delete uploaded storage object if DB record creation fails
    logger.error(
      'Database record creation failed during ingestion. Attempting storage cleanup...',
      dbError,
      { storageKey }
    );
    await deleteDocumentObject(supabase, storageKey);
    throw dbError;
  }
}
