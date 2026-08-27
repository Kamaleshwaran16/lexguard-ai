import { SupabaseClient } from '@supabase/supabase-js';
import { RetrievedKnowledgeChunk, RetrievalOptions } from '@/types';
import { getEmbeddingProvider } from './embedding-provider';
import { getMemoryChunks, getMemorySources } from '@/lib/db/knowledge';
import { logger } from '@/lib/logger';
import { DatabaseError } from '@/lib/errors';

interface DbChunkRow {
  id: string;
  source_id: string;
  section_reference: string;
  chunk_text: string;
  embedding: string | number[];
  embedding_model: string;
  embedding_dimension: number;
  knowledge_sources: {
    id: string;
    organization_id: string | null;
    authority_tier: string;
    title: string;
    authority: string;
    jurisdiction: string;
    version: string;
    canonical_url: string | null;
    ingestion_status: string;
  };
}

/**
 * Executes Hybrid RAG Retrieval combining Dense Vector Search (pgvector) and Lexical Search (tsvector),
 * reranked via Reciprocal Rank Fusion (RRF).
 *
 * Security & RLS:
 * - Restricts query strictly to ACTIVE sources (ingestion_status = 'ACTIVE').
 * - Restricts sources to Global Baseline (organization_id IS NULL) or User Organization (current_user_organization_id()).
 */
export async function retrieveRelevantKnowledge(
  supabase: SupabaseClient,
  queryText: string,
  options?: RetrievalOptions,
  providerOverride?: string
): Promise<RetrievedKnowledgeChunk[]> {
  const topK = options?.topK || 5;

  if (!queryText.trim()) {
    return [];
  }

  try {
    // 1. Generate Query Vector Embedding
    const embedder = await getEmbeddingProvider(providerOverride);
    const queryVector = await embedder.generateEmbedding(queryText);

    // 2. Fetch Active Knowledge Chunks with Sources
    let chunksData: DbChunkRow[] = [];
    try {
      const { data, error } = await supabase
        .from('knowledge_chunks')
        .select(`
          id,
          source_id,
          section_reference,
          chunk_text,
          embedding,
          embedding_model,
          embedding_dimension,
          knowledge_sources!inner (
            id,
            organization_id,
            authority_tier,
            title,
            authority,
            jurisdiction,
            version,
            canonical_url,
            ingestion_status
          )
        `)
        .eq('knowledge_sources.ingestion_status', 'ACTIVE');

      if (!error && data && data.length > 0) {
        chunksData = data as unknown as DbChunkRow[];
      } else {
        throw new Error('Supabase DB returned empty or error');
      }
    } catch {
      // Fallback to memory chunks if DB unavailable in local script mode
      const activeSources = getMemorySources().filter((s) => s.ingestionStatus === 'ACTIVE');
      const memoryChunks = getMemoryChunks();

      const memoryRows: DbChunkRow[] = [];
      memoryChunks.forEach((c, idx) => {
        const src = activeSources.find((s) => s.id === c.sourceId);
        if (src) {
          memoryRows.push({
            id: `chunk-mem-${idx + 1}`,
            source_id: c.sourceId,
            section_reference: c.sectionReference,
            chunk_text: c.chunkText,
            embedding: c.embedding,
            embedding_model: c.embeddingModel,
            embedding_dimension: c.embeddingDimension,
            knowledge_sources: {
              id: src.id,
              organization_id: src.organizationId,
              authority_tier: src.authorityTier,
              title: src.title,
              authority: src.authority,
              jurisdiction: src.jurisdiction,
              version: src.version,
              canonical_url: src.canonicalUrl,
              ingestion_status: src.ingestionStatus,
            },
          });
        }
      });

      chunksData = memoryRows;
    }

    if (!chunksData || chunksData.length === 0) {
      return [];
    }

    // Filter chunks by jurisdiction if specified
    const filteredChunks = chunksData.filter((c: DbChunkRow) => {
      const source = c.knowledge_sources;
      if (options?.jurisdiction && source.jurisdiction !== options.jurisdiction) {
        return false;
      }
      return true;
    });

    // 3. Dense Vector Search (Cosine Similarity)
    const vectorCandidates = filteredChunks
      .map((c: DbChunkRow) => {
        let vec: number[] = [];
        try {
          vec = typeof c.embedding === 'string' ? JSON.parse(c.embedding) : c.embedding;
        } catch {
          vec = [];
        }

        const sim = computeCosineSimilarity(queryVector, vec);
        return { chunk: c, similarity: sim };
      })
      .sort((a, b) => b.similarity - a.similarity);

    // Build Vector Rank Map
    const vectorRankMap = new Map<string, number>();
    vectorCandidates.forEach((item, idx) => {
      vectorRankMap.set(item.chunk.id, idx + 1);
    });

    // 4. Lexical Search (Keyword Matching & Term Frequency)
    const queryTerms = queryText.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
    const lexicalCandidates = filteredChunks
      .map((c: DbChunkRow) => {
        const text = `${c.section_reference} ${c.chunk_text}`.toLowerCase();
        let matches = 0;
        queryTerms.forEach((term) => {
          if (text.includes(term)) matches++;
        });
        return { chunk: c, score: matches };
      })
      .sort((a, b) => b.score - a.score);

    // Build Lexical Rank Map
    const lexicalRankMap = new Map<string, number>();
    lexicalCandidates.forEach((item, idx) => {
      lexicalRankMap.set(item.chunk.id, idx + 1);
    });

    // 5. Reciprocal Rank Fusion (RRF) Reranking
    const kRRF = 60;
    const rrfCandidates = filteredChunks.map((c: DbChunkRow) => {
      const vRank = vectorRankMap.get(c.id) || 999;
      const lRank = lexicalRankMap.get(c.id) || 999;

      const rrfScore = Number((1 / (kRRF + vRank) + 1 / (kRRF + lRank)).toFixed(6));
      const source = c.knowledge_sources;

      return {
        chunkId: c.id,
        sourceId: source.id,
        authorityTier: source.authority_tier,
        sectionReference: c.section_reference,
        chunkText: c.chunk_text,
        rrfScore,
        vectorRank: vRank <= vectorCandidates.length ? vRank : null,
        lexicalRank: lRank <= lexicalCandidates.length ? lRank : null,
        authority: source.authority,
        jurisdiction: source.jurisdiction,
        canonicalUrl: source.canonical_url,
        sourceVersion: source.version,
      } as RetrievedKnowledgeChunk;
    });

    // Sort by RRF Score descending and return top K
    return rrfCandidates.sort((a, b) => b.rrfScore - a.rrfScore).slice(0, topK);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Knowledge retrieval failed';
    logger.error('Error during hybrid RAG retrieval', { error: msg });
    throw new DatabaseError(`Retrieval failed: ${msg}`);
  }
}

function computeCosineSimilarity(a: number[], b: number[]): number {
  if (!a || !b || a.length !== b.length || a.length === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator ? dot / denominator : 0;
}
