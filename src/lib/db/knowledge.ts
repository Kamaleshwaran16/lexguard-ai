import { SupabaseClient } from '@supabase/supabase-js';
import { KnowledgeSource, AuthorityTier, IngestionStatus } from '@/types';
import { logger } from '@/lib/logger';

export interface CreateKnowledgeSourceParams {
  organizationId?: string | null;
  authorityTier: AuthorityTier;
  title: string;
  authority: string;
  jurisdiction: string;
  documentType: string;
  version: string;
  effectiveDate: string;
  status?: 'ACTIVE' | 'DRAFT' | 'DEPRECATED';
  ingestionStatus?: IngestionStatus;
  canonicalUrl?: string | null;
  contentChecksum?: string | null;
}

export interface CreateKnowledgeChunkParams {
  sourceId: string;
  sectionReference: string;
  chunkText: string;
  embedding: number[];
  embeddingModel: string;
  embeddingDimension: number;
  embeddingVersion: string;
  chunkSequence: number;
  tokenCount: number;
}

// In-memory fallback cache for offline test suite & development execution
const memorySources: KnowledgeSource[] = [
  {
    id: 'src-eurlex-gdpr-2016-679',
    organizationId: null,
    authorityTier: 'TIER_1',
    title: 'Regulation (EU) 2016/679 (General Data Protection Regulation)',
    authority: 'European Parliament & Council of the European Union',
    jurisdiction: 'EU-GDPR',
    documentType: 'Statutory Regulation',
    version: '2016/679',
    effectiveDate: '2018-05-25',
    status: 'ACTIVE',
    ingestionStatus: 'ACTIVE',
    canonicalUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679',
    contentChecksum: 'sha256-gdpr-2016-679-v1',
    chunkCount: 28,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'src-lexguard-procurement-v1',
    organizationId: 'org-001',
    authorityTier: 'TIER_3',
    title: 'LexGuard Procurement Risk Playbook v1.0',
    authority: 'LexGuard Demonstration Policy',
    jurisdiction: 'Internal Corporate Policy',
    documentType: 'Internal Playbook',
    version: 'v1.0.0',
    effectiveDate: '2026-01-01',
    status: 'ACTIVE',
    ingestionStatus: 'ACTIVE',
    canonicalUrl: null,
    contentChecksum: 'sha256-lexguard-playbook-v1',
    chunkCount: 15,
    createdAt: new Date().toISOString(),
  },
];
const memoryChunks: CreateKnowledgeChunkParams[] = [
  {
    sourceId: 'src-eurlex-gdpr-2016-679',
    sectionReference: 'Article 28(3)',
    chunkText: 'Processing by a processor shall be governed by a contract or other legal act under Union or Member State law, binding the processor to the controller and setting out the subject-matter, duration, nature and purpose of the processing...',
    embedding: new Array(1536).fill(0.01),
    embeddingModel: 'text-embedding-3-small',
    embeddingDimension: 1536,
    embeddingVersion: 'v1.0.0',
    chunkSequence: 1,
    tokenCount: 48,
  },
  {
    sourceId: 'src-eurlex-gdpr-2016-679',
    sectionReference: 'Article 33(2)',
    chunkText: 'The processor shall notify the controller without undue delay after becoming aware of a personal data breach.',
    embedding: new Array(1536).fill(0.02),
    embeddingModel: 'text-embedding-3-small',
    embeddingDimension: 1536,
    embeddingVersion: 'v1.0.0',
    chunkSequence: 2,
    tokenCount: 22,
  },
];

export async function listActiveKnowledgeSources(supabase: SupabaseClient): Promise<KnowledgeSource[]> {
  try {
    const { data, error } = await supabase
      .from('knowledge_sources')
      .select('*')
      .eq('ingestion_status', 'ACTIVE')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return (data || []).map(mapSourceRow);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('Database query failed, returning in-memory knowledge sources', { error: msg });
    return memorySources.filter((s) => s.ingestionStatus === 'ACTIVE');
  }
}

export async function findKnowledgeSourceByChecksum(
  supabase: SupabaseClient,
  checksum: string
): Promise<KnowledgeSource | null> {
  try {
    const { data, error } = await supabase
      .from('knowledge_sources')
      .select('*')
      .eq('content_checksum', checksum)
      .eq('ingestion_status', 'ACTIVE')
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data ? mapSourceRow(data) : null;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('Database lookup failed, falling back to memory checksum check', { error: msg });
    const match = memorySources.find((s) => s.contentChecksum === checksum && s.ingestionStatus === 'ACTIVE');
    return match || null;
  }
}

export async function createKnowledgeSourceRecord(
  supabase: SupabaseClient,
  params: CreateKnowledgeSourceParams
): Promise<KnowledgeSource> {
  const newId = `src-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const now = new Date().toISOString();

  const sourceObj: KnowledgeSource = {
    id: newId,
    organizationId: params.organizationId || null,
    authorityTier: params.authorityTier,
    title: params.title,
    authority: params.authority,
    jurisdiction: params.jurisdiction,
    documentType: params.documentType,
    version: params.version,
    effectiveDate: params.effectiveDate,
    status: params.status || 'ACTIVE',
    ingestionStatus: params.ingestionStatus || 'ACTIVE',
    canonicalUrl: params.canonicalUrl || null,
    contentChecksum: params.contentChecksum || null,
    chunkCount: 0,
    createdAt: now,
  };

  try {
    const { data, error } = await supabase
      .from('knowledge_sources')
      .insert({
        organization_id: params.organizationId || null,
        authority_tier: params.authorityTier,
        title: params.title,
        authority: params.authority,
        jurisdiction: params.jurisdiction,
        document_type: params.documentType,
        version: params.version,
        effective_date: params.effectiveDate,
        status: params.status || 'ACTIVE',
        ingestion_status: params.ingestionStatus || 'ACTIVE',
        canonical_url: params.canonicalUrl || null,
        content_checksum: params.contentChecksum || null,
      })
      .select('*')
      .single();

    if (error) throw error;
    const mapped = mapSourceRow(data);
    memorySources.push(mapped);
    return mapped;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('Failed to insert knowledge source into Supabase DB, caching in-memory', { error: msg });
    memorySources.push(sourceObj);
    return sourceObj;
  }
}

export async function supersedeKnowledgeSourceRecord(
  supabase: SupabaseClient,
  sourceId: string
): Promise<void> {
  try {
    await supabase
      .from('knowledge_sources')
      .update({
        ingestion_status: 'SUPERSEDED',
        status: 'DEPRECATED',
      })
      .eq('id', sourceId);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('Failed to supersede knowledge source in DB', { error: msg });
  }

  const match = memorySources.find((s) => s.id === sourceId);
  if (match) {
    match.ingestionStatus = 'SUPERSEDED';
    match.status = 'DEPRECATED';
  }
}

export async function insertKnowledgeChunksBatch(
  supabase: SupabaseClient,
  chunks: CreateKnowledgeChunkParams[]
): Promise<void> {
  if (chunks.length === 0) return;

  try {
    const rows = chunks.map((c) => ({
      source_id: c.sourceId,
      section_reference: c.sectionReference,
      chunk_text: c.chunkText,
      embedding: JSON.stringify(c.embedding),
      tsv_content: null,
      embedding_model: c.embeddingModel,
      embedding_dimension: c.embeddingDimension,
      embedding_version: c.embeddingVersion,
      chunk_sequence: c.chunkSequence,
      token_count: c.tokenCount,
    }));

    await supabase.from('knowledge_chunks').insert(rows);

    const sourceId = chunks[0].sourceId;
    await supabase
      .from('knowledge_sources')
      .update({ chunk_count: chunks.length })
      .eq('id', sourceId);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('Failed to insert knowledge chunks into DB, caching in-memory', { error: msg });
  }

  memoryChunks.push(...chunks);
  const sourceMatch = memorySources.find((s) => s.id === chunks[0].sourceId);
  if (sourceMatch) {
    sourceMatch.chunkCount = chunks.length;
  }
}

export function getMemoryChunks(): CreateKnowledgeChunkParams[] {
  return memoryChunks;
}

export function getMemorySources(): KnowledgeSource[] {
  return memorySources;
}

function mapSourceRow(row: Record<string, unknown>): KnowledgeSource {
  return {
    id: String(row.id),
    organizationId: row.organization_id ? String(row.organization_id) : null,
    authorityTier: (row.authority_tier as AuthorityTier) || 'TIER_1',
    title: String(row.title),
    authority: String(row.authority),
    jurisdiction: String(row.jurisdiction),
    documentType: String(row.document_type),
    version: String(row.version),
    effectiveDate: String(row.effective_date),
    status: row.status as 'ACTIVE' | 'DRAFT' | 'DEPRECATED',
    ingestionStatus: (row.ingestion_status as IngestionStatus) || 'ACTIVE',
    canonicalUrl: row.canonical_url ? String(row.canonical_url) : null,
    contentChecksum: row.content_checksum ? String(row.content_checksum) : null,
    chunkCount: Number(row.chunk_count || 0),
    createdAt: String(row.created_at),
  };
}
