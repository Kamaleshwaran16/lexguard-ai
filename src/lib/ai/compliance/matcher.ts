import { ComplianceRequirement } from '@/types';

export interface ExtractedContractClause {
  id: string;
  stableClauseId: string;
  rawText: string;
  pageStart: number;
  pageEnd: number;
  classifiedCategory?: string | null;
}

export function filterCandidateClausesForRequirement(
  clauses: ExtractedContractClause[],
  requirement: ComplianceRequirement
): ExtractedContractClause[] {
  if (!clauses || clauses.length === 0) return [];

  const targetCategories = (requirement.targetClauseCategories || []).map((c) => c.toLowerCase());

  // 1. Primary Narrowing: Match by Phase 5 Clause Category
  const categoryMatched = clauses.filter((c) => {
    if (!c.classifiedCategory) return false;
    return targetCategories.includes(c.classifiedCategory.toLowerCase());
  });

  if (categoryMatched.length > 0) {
    return categoryMatched;
  }

  // 2. Secondary Keyword Fallback Narrowing if no Phase 5 category matched
  const reqKeywords = requirement.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
  const keywordMatched = clauses.filter((c) => {
    const text = c.rawText.toLowerCase();
    return reqKeywords.some((kw) => text.includes(kw));
  });

  return keywordMatched.length > 0 ? keywordMatched : clauses.slice(0, 10);
}
