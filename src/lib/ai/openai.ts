import { LLMProvider, ClauseIntelligenceInput, LLMProviderResult } from './provider';
import { ClauseIntelligenceSchema } from './schemas/clause-intelligence';
import { CLAUSE_INTELLIGENCE_SYSTEM_PROMPT, buildClauseIntelligencePrompt } from './prompts/clause-intelligence';
import { AI_CONFIG } from '@/config/ai';
import { ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';

export class OpenAIProvider implements LLMProvider {
  id = 'openai';
  modelName: string;

  constructor(modelName?: string) {
    this.modelName = modelName || process.env.AI_MODEL || AI_CONFIG.models.openai.primary;
  }

  async analyzeClause(input: ClauseIntelligenceInput): Promise<LLMProviderResult> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new ValidationError('OPENAI_API_KEY environment variable is missing.');
    }

    const userPrompt = buildClauseIntelligencePrompt(input);
    const maxRetries = AI_CONFIG.limits.retryBudget;

    let attempt = 0;
    let lastError: Error | null = null;

    while (attempt <= maxRetries) {
      attempt++;
      const startTime = Date.now();

      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: this.modelName,
            temperature: AI_CONFIG.limits.temperature,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: CLAUSE_INTELLIGENCE_SYSTEM_PROMPT },
              { role: 'user', content: userPrompt },
            ],
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          // Rate limit check (429) or transient 5xx
          if (response.status === 429 || response.status >= 500) {
            logger.warn(`OpenAI transient failure (status ${response.status}), retrying...`, { attempt });
            if (attempt <= maxRetries) {
              await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
              continue;
            }
          }
          throw new Error(`OpenAI API error (${response.status}): ${errText}`);
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error('OpenAI returned empty message content.');
        }

        const parsedJson = JSON.parse(content);
        const validatedOutput = ClauseIntelligenceSchema.parse(parsedJson);

        const promptTokens = data.usage?.prompt_tokens ?? null;
        const completionTokens = data.usage?.completion_tokens ?? null;
        const durationMs = Date.now() - startTime;

        return {
          output: validatedOutput,
          promptTokens,
          completionTokens,
          durationMs,
        };
      } catch (err: unknown) {
        lastError = err instanceof Error ? err : new Error(String(err));
        logger.warn(`Clause AI analysis attempt ${attempt} failed`, { error: lastError.message });

        if (attempt <= maxRetries) {
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
    }

    throw new ValidationError(`OpenAI Clause Classification failed after ${maxRetries + 1} attempts: ${lastError?.message}`);
  }
}
