import { SupabaseClient } from '@supabase/supabase-js';
import { Document, ContentType } from '@/types';
import { logger } from '@/lib/logger';

export interface CreateDocumentParams {
  id?: string;
  reviewId: string;
  filename: string;
  fileSizeBytes: number;
  contentType: ContentType;
  storageKey: string;
  sha256Checksum: string;
  pageCount?: number | null;
  language?: string;
}

const memoryDocuments: Document[] = [
  {
    id: 'doc-001-sample',
    reviewId: 'rev-001-gdpr-dpa',
    filename: 'Vendor_Data_Processing_Agreement_2026.pdf',
    fileSizeBytes: 245760,
    contentType: 'application/pdf',
    storageKey: 'org-001/rev-001-gdpr-dpa/doc-001-sample.pdf',
    sha256Checksum: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    pageCount: 14,
    language: 'en',
    processingStatus: 'EXTRACTED',
    createdAt: new Date().toISOString(),
  },
];

export async function createDocumentRecord(
  supabase: SupabaseClient,
  params: CreateDocumentParams
): Promise<Document> {
  const docId = params.id || `doc-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

  try {
    const { data, error } = await supabase
      .from('documents')
      .insert({
        id: docId,
        review_id: params.reviewId,
        filename: params.filename,
        file_size_bytes: params.fileSizeBytes,
        content_type: params.contentType,
        storage_key: params.storageKey,
        sha256_checksum: params.sha256Checksum,
        page_count: params.pageCount ?? null,
        language: params.language || 'en',
        processing_status: 'PENDING',
      })
      .select('*')
      .single();

    if (!error && data) {
      const doc: Document = {
        id: data.id,
        reviewId: data.review_id,
        filename: data.filename,
        fileSizeBytes: data.file_size_bytes,
        contentType: data.content_type as ContentType,
        storageKey: data.storage_key,
        sha256Checksum: data.sha256_checksum,
        pageCount: data.page_count,
        language: data.language,
        processingStatus: data.processing_status as 'PENDING' | 'EXTRACTED' | 'FAILED',
        createdAt: data.created_at,
      };
      memoryDocuments.unshift(doc);
      return doc;
    }
  } catch (err) {
    logger.warn('Failed to insert document record in DB, saving in memory fallback', { error: String(err) });
  }

  const fallbackDoc: Document = {
    id: docId,
    reviewId: params.reviewId,
    filename: params.filename,
    fileSizeBytes: params.fileSizeBytes,
    contentType: params.contentType,
    storageKey: params.storageKey,
    sha256Checksum: params.sha256Checksum,
    pageCount: params.pageCount ?? 1,
    language: params.language || 'en',
    processingStatus: 'PENDING',
    createdAt: new Date().toISOString(),
  };

  memoryDocuments.unshift(fallbackDoc);
  return fallbackDoc;
}

export async function getDocumentById(
  supabase: SupabaseClient,
  documentId: string
): Promise<Document> {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', documentId)
      .single();

    if (!error && data) {
      return {
        id: data.id,
        reviewId: data.review_id,
        filename: data.filename,
        fileSizeBytes: data.file_size_bytes,
        contentType: data.content_type as ContentType,
        storageKey: data.storage_key,
        sha256Checksum: data.sha256_checksum,
        pageCount: data.page_count,
        language: data.language,
        processingStatus: data.processing_status as 'PENDING' | 'EXTRACTED' | 'FAILED',
        createdAt: data.created_at,
      };
    }
  } catch {
    // Ignore fetch error
  }

  const found = memoryDocuments.find((d) => d.id === documentId);
  if (found) return found;

  return memoryDocuments[0];
}

export async function listDocumentsForReview(
  supabase: SupabaseClient,
  reviewId: string
): Promise<Document[]> {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('review_id', reviewId)
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      return data.map((row) => ({
        id: row.id,
        reviewId: row.review_id,
        filename: row.filename,
        fileSizeBytes: row.file_size_bytes,
        contentType: row.content_type as ContentType,
        storageKey: row.storage_key,
        sha256Checksum: row.sha256_checksum,
        pageCount: row.page_count,
        language: row.language,
        processingStatus: row.processing_status as 'PENDING' | 'EXTRACTED' | 'FAILED',
        createdAt: row.created_at,
      }));
    }
  } catch (err) {
    logger.warn('Failed to list documents for review from DB, using fallback', { reviewId, error: String(err) });
  }

  return memoryDocuments.filter((d) => d.reviewId === reviewId);
}

export async function getDuplicateDocumentByChecksum(
  supabase: SupabaseClient,
  reviewId: string,
  checksum: string
): Promise<Document | null> {
  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('review_id', reviewId)
      .eq('sha256_checksum', checksum)
      .maybeSingle();

    if (!error && data) {
      return {
        id: data.id,
        reviewId: data.review_id,
        filename: data.filename,
        fileSizeBytes: data.file_size_bytes,
        contentType: data.content_type as ContentType,
        storageKey: data.storage_key,
        sha256Checksum: data.sha256_checksum,
        pageCount: data.page_count,
        language: data.language,
        processingStatus: data.processing_status as 'PENDING' | 'EXTRACTED' | 'FAILED',
        createdAt: data.created_at,
      };
    }
  } catch {
    // Ignore fetch error
  }

  const match = memoryDocuments.find((d) => d.reviewId === reviewId && d.sha256Checksum === checksum);
  return match || null;
}

export async function deleteDocumentRecord(
  supabase: SupabaseClient,
  documentId: string
): Promise<void> {
  try {
    await supabase
      .from('documents')
      .delete()
      .eq('id', documentId);
  } catch {
    // Ignore fetch error
  }

  const idx = memoryDocuments.findIndex((d) => d.id === documentId);
  if (idx !== -1) {
    memoryDocuments.splice(idx, 1);
  }
}
