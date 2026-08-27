import { z } from 'zod';

/**
 * LexGuard AI — Environment Variable Schema & Validation
 * 
 * Validates process.env variables at runtime to ensure system configuration integrity.
 */

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),

  // Database
  DATABASE_URL: z.string().min(1).default('postgresql://postgres:password@localhost:5432/lexguard_db'),

  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: z.string().min(1).default('https://your-supabase-project.supabase.co'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).default('your-supabase-anon-key'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).default('your-supabase-service-role-key'),

  // AI Provider
  AI_PROVIDER: z.enum(['OPENAI', 'GEMINI', 'ANTHROPIC']).default('OPENAI'),
  OPENAI_API_KEY: z.string().default('sk-placeholder-openai-api-key'),
  GEMINI_API_KEY: z.string().default('placeholder-gemini-api-key'),
  EMBEDDING_MODEL: z.string().default('text-embedding-3-small'),
});

export type Env = z.infer<typeof envSchema>;

export function getEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.warn('⚠️ Environment variable validation warning:', result.error.flatten().fieldErrors);
    // Return fallback parsed object using defaults during build/phase 0 setup
    return envSchema.parse({
      NODE_ENV: process.env.NODE_ENV || 'development',
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    });
  }
  return result.data;
}

export const env = getEnv();
