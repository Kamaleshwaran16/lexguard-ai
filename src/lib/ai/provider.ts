import { ClauseCategory, ClauseType, ClauseAttributes } from '@/types';
import { AI_CONFIG } from '@/config/ai';

export interface ClauseIntelligenceInput {
  clauseId: string;
  rawText: string;
  sectionTitle?: string;
  sectionNumber?: string | null;
}

export interface ClauseIntelligenceOutput {
  category: ClauseCategory;
  clauseType: ClauseType;
  confidence: number;
  attributes: ClauseAttributes;
}

export interface LLMProviderResult {
  output: ClauseIntelligenceOutput;
  promptTokens: number | null;
  completionTokens: number | null;
  durationMs: number;
}

export interface LLMProvider {
  id: string;
  modelName: string;
  analyzeClause(input: ClauseIntelligenceInput): Promise<LLMProviderResult>;
}

/**
 * Returns configured LLMProvider instance based on process.env settings or AI_CONFIG defaults.
 */
export async function getLLMProvider(customProviderName?: string): Promise<LLMProvider> {
  const providerName = customProviderName || process.env.AI_PROVIDER || AI_CONFIG.defaultProvider;

  if (providerName.toUpperCase() === 'MOCK' || process.env.MOCK_AI_PROVIDER === 'true') {
    const { MockLLMProvider } = await import('./mock-provider');
    return new MockLLMProvider();
  }

  if (providerName.toUpperCase() === 'OPENAI') {
    const { OpenAIProvider } = await import('./openai');
    return new OpenAIProvider();
  }

  // Fallback to Mock provider if external key is not present or unsupported provider configured
  if (!process.env.OPENAI_API_KEY) {
    const { MockLLMProvider } = await import('./mock-provider');
    return new MockLLMProvider();
  }

  const { OpenAIProvider } = await import('./openai');
  return new OpenAIProvider();
}
