import { SupabaseClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { AuthorityTier, KnowledgeSource } from '@/types';
import { chunkLegalSource, GeneratedChunk } from './chunking';
import { getEmbeddingProvider } from './embedding-provider';
import {
  findKnowledgeSourceByChecksum,
  createKnowledgeSourceRecord,
  insertKnowledgeChunksBatch,
  CreateKnowledgeChunkParams,
} from '@/lib/db/knowledge';
import { logger } from '@/lib/logger';
import { ValidationError } from '@/lib/errors';

export interface IngestKnowledgeSourceInput {
  organizationId?: string | null;
  authorityTier: AuthorityTier;
  title: string;
  authority: string;
  jurisdiction: string;
  documentType: string;
  version: string;
  effectiveDate: string;
  canonicalUrl?: string | null;
  sections: { sectionReference: string; text: string }[];
  providerOverride?: string;
}

export async function ingestKnowledgeSourcePipeline(
  supabase: SupabaseClient,
  input: IngestKnowledgeSourceInput
): Promise<{ source: KnowledgeSource; chunksIngested: number }> {
  if (!input.sections || input.sections.length === 0) {
    throw new ValidationError('Knowledge source ingestion requires at least one content section');
  }

  // 1. Calculate SHA-256 Digest for Content Integrity & Idempotency
  const rawTextBuffer = input.sections.map((s) => `${s.sectionReference}\n${s.text}`).join('\n\n');
  const checksum = crypto.createHash('sha256').update(rawTextBuffer, 'utf8').digest('hex');

  // 2. Check for Duplicate Active Source by Checksum
  const existingSource = await findKnowledgeSourceByChecksum(supabase, checksum);
  if (existingSource) {
    logger.info('Knowledge source checksum already exists and active, returning existing record', {
      sourceId: existingSource.id,
      checksum,
    });
    return { source: existingSource, chunksIngested: existingSource.chunkCount };
  }

  // 3. Perform Structural Legal Chunking
  const chunks: GeneratedChunk[] = chunkLegalSource(input.sections);
  logger.info('Structural legal chunking completed', {
    sections: input.sections.length,
    chunksGenerated: chunks.length,
  });

  // 4. Generate Embeddings using EmbeddingProvider Strategy
  const embedder = await getEmbeddingProvider(input.providerOverride);
  const chunkTexts = chunks.map((c) => `${c.sectionReference}\n\n${c.chunkText}`);
  const embeddings = await embedder.generateEmbeddingsBatch(chunkTexts);

  // 5. Create Source Record in Database
  const sourceRecord = await createKnowledgeSourceRecord(supabase, {
    organizationId: input.organizationId,
    authorityTier: input.authorityTier,
    title: input.title,
    authority: input.authority,
    jurisdiction: input.jurisdiction,
    documentType: input.documentType,
    version: input.version,
    effectiveDate: input.effectiveDate,
    canonicalUrl: input.canonicalUrl,
    contentChecksum: checksum,
    ingestionStatus: 'ACTIVE',
    status: 'ACTIVE',
  });

  // 6. Create Chunks in Database
  const chunkParams: CreateKnowledgeChunkParams[] = chunks.map((c: GeneratedChunk, idx: number) => ({
    sourceId: sourceRecord.id,
    sectionReference: c.sectionReference,
    chunkText: c.chunkText,
    embedding: embeddings[idx],
    embeddingModel: embedder.modelName,
    embeddingDimension: embedder.dimensions,
    embeddingVersion: 'v1',
    chunkSequence: c.chunkSequence,
    tokenCount: c.tokenCount,
  }));

  await insertKnowledgeChunksBatch(supabase, chunkParams);

  logger.info('Successfully ingested and activated knowledge source', {
    sourceId: sourceRecord.id,
    title: sourceRecord.title,
    chunkCount: chunks.length,
  });

  return { source: sourceRecord, chunksIngested: chunks.length };
}
