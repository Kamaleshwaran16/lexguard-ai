import { EmbeddingProvider } from './embedding-provider';

export class MockEmbeddingProvider implements EmbeddingProvider {
  public id = 'mock';
  public modelName = 'text-embedding-3-small';
  public dimensions = 1536;

  async generateEmbedding(text: string): Promise<number[]> {
    return this.hashToVector(text, this.dimensions);
  }

  async generateEmbeddingsBatch(texts: string[]): Promise<number[][]> {
    return texts.map((t) => this.hashToVector(t, this.dimensions));
  }

  /**
   * Generates a unit-normalized pseudo-random 1536-dim vector deterministically based on text seed.
   */
  private hashToVector(text: string, dim: number): number[] {
    const vector: number[] = new Array(dim);
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }

    let normSq = 0;
    for (let i = 0; i < dim; i++) {
      const val = Math.sin(hash + i * 0.1);
      vector[i] = val;
      normSq += val * val;
    }

    const norm = Math.sqrt(normSq) || 1;
    return vector.map((v) => Number((v / norm).toFixed(6)));
  }
}
