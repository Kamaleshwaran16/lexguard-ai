import { EmbeddingProvider } from './embedding-provider';
import { logger } from '@/lib/logger';
import { ExternalServiceError } from '@/lib/errors';

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  id = 'openai';
  modelName: string;
  dimensions: number;

  constructor(modelName?: string, dimensions?: number) {
    this.modelName = modelName || 'text-embedding-3-small';
    this.dimensions = dimensions || 1536;
  }

  async generateEmbedding(text: string): Promise<number[]> {
    if (!text.trim()) {
      return new Array(this.dimensions).fill(0);
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      logger.warn('OPENAI_API_KEY missing, using mock fallback embedding');
      return this.generateMockFallbackEmbedding(text);
    }

    try {
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: this.modelName,
          input: text,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`OpenAI Embeddings API error (${response.status}): ${errText}`);
      }

      const data = await response.json();
      const embedding = data.data?.[0]?.embedding;
      if (!Array.isArray(embedding)) {
        throw new Error('Invalid embedding vector returned from OpenAI');
      }

      return embedding;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error('Failed to generate OpenAI embedding', { error: msg });
      throw new ExternalServiceError('OpenAI Embeddings', msg);
    }
  }

  async generateEmbeddingsBatch(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return Promise.all(texts.map((t) => this.generateMockFallbackEmbedding(t)));
    }

    try {
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: this.modelName,
          input: texts,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`OpenAI Batch Embeddings API error (${response.status}): ${errText}`);
      }

      const data = await response.json();
      const items = data.data || [];
      return items.map((item: { embedding: number[] }) => item.embedding);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error('Failed to generate OpenAI batch embeddings', { error: msg });
      throw new ExternalServiceError('OpenAI Batch Embeddings', msg);
    }
  }

  private generateMockFallbackEmbedding(text: string): number[] {
    const vector = new Array(this.dimensions).fill(0);
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }

    for (let i = 0; i < this.dimensions; i++) {
      const val = Math.sin(hash + i) * 0.5 + 0.5;
      vector[i] = Number(val.toFixed(6));
    }

    // L2 Normalize
    const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0));
    return norm ? vector.map((v) => Number((v / norm).toFixed(6))) : vector;
  }
}
