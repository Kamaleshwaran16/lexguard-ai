export interface EmbeddingProvider {
  id: string;
  modelName: string;
  dimensions: number;
  generateEmbedding(text: string): Promise<number[]>;
  generateEmbeddingsBatch(texts: string[]): Promise<number[][]>;
}

export async function getEmbeddingProvider(overrideProvider?: string): Promise<EmbeddingProvider> {
  const providerKey = overrideProvider || process.env.AI_PROVIDER || 'mock';

  if (providerKey.toLowerCase() === 'openai') {
    const { OpenAIEmbeddingProvider } = await import('./openai-embedding');
    return new OpenAIEmbeddingProvider();
  }

  const { MockEmbeddingProvider } = await import('./mock-embedding');
  return new MockEmbeddingProvider();
}
