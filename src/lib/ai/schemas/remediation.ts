import { z } from 'zod';

export const RemediationOutputSchema = z.object({
  findingId: z.string(),
  remediationType: z.enum([
    'ADD_MISSING_LANGUAGE',
    'STRENGTHEN_EXISTING_LANGUAGE',
    'CLARIFY_AMBIGUITY',
    'REMOVE_CONFLICT',
    'REBALANCE_OBLIGATION',
    'LIMIT_EXPOSURE',
    'ADD_PROCEDURAL_CONTROL',
    'REVIEW_WITH_COUNSEL',
  ]),
  issueSummary: z.string().min(5),
  recommendedAction: z.string().min(10),
  suggestedLanguage: z.string().nullable(),
  rationale: z.string().min(10),
  citedClauseIds: z.array(z.string()).default([]),
  citedAuthorityChunkIds: z.array(z.string()).default([]),
  confidence: z.number().min(0.0).max(1.0).default(0.9),
  caveats: z.array(z.string()).default([
    'Draft for human/legal review. LexGuard AI does not guarantee statutory compliance or legal sufficiency.',
  ]),
});

export type RemediationOutput = z.infer<typeof RemediationOutputSchema>;
