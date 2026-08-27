import { z } from 'zod';
import { REVIEW_CONFIG } from '@/config/review';

/**
 * Zod schema validating the 22 canonical clause categories.
 */
export const ClauseCategorySchema = z.enum(REVIEW_CONFIG.clauseTaxonomy);

/**
 * Zod schema validating the 10 clause types.
 */
export const ClauseTypeSchema = z.enum([
  'obligation',
  'permission',
  'prohibition',
  'definition',
  'condition',
  'representation',
  'warranty',
  'remedy',
  'process',
  'exception',
]);

/**
 * Zod schema validating AI confidence (0.00 to 1.00).
 */
export const ConfidenceSchema = z.number().min(0).max(1);

/**
 * Zod schema validating explicit semantic attribute flags.
 */
export const ClauseAttributesSchema = z.object({
  containsDataProcessing: z.boolean(),
  containsSecurityObligation: z.boolean(),
  containsRetentionRequirement: z.boolean(),
  containsDeletionRequirement: z.boolean(),
  containsAuditRight: z.boolean(),
  containsSubcontractingProvision: z.boolean(),
  containsLiabilityAllocation: z.boolean(),
  containsIndemnity: z.boolean(),
  containsTerminationRight: z.boolean(),
  containsIPOwnership: z.boolean(),
});

/**
 * Complete Zod schema for structured clause intelligence LLM output.
 */
export const ClauseIntelligenceSchema = z.object({
  category: ClauseCategorySchema,
  clauseType: ClauseTypeSchema,
  confidence: ConfidenceSchema,
  attributes: ClauseAttributesSchema,
});

export type ClauseIntelligencePayload = z.infer<typeof ClauseIntelligenceSchema>;
