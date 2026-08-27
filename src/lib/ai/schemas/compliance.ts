import { z } from 'zod';

export const ComplianceAssessmentOutputSchema = z.object({
  requirementId: z.string(),
  applicability: z.enum(['APPLICABLE', 'NOT_APPLICABLE', 'INSUFFICIENT_CONTEXT']),
  status: z.enum(['SATISFIED', 'PARTIALLY_SATISFIED', 'NOT_SATISFIED', 'NOT_APPLICABLE', 'INSUFFICIENT_EVIDENCE']),
  evidenceCoverage: z.enum(['FULL', 'PARTIAL', 'NONE', 'CONFLICTING']),
  confidence: z.number().min(0).max(1),
  rationale: z.string().min(10),
  citedClauseIds: z.array(z.string()),
  citedAuthorityChunkIds: z.array(z.string()),
  missingElements: z.array(z.string()),
  uncertainties: z.array(z.string()),
});

export type ComplianceAssessmentOutput = z.infer<typeof ComplianceAssessmentOutputSchema>;
