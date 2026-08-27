import { ExtractedPage, ExtractedSection, ExtractedClause } from './types';

/**
 * Deterministically segments extracted document sections into atomic contractual clauses.
 * Supports hierarchical clause patterns: 1.1, 1.1.1, 8(a), 8(a)(i), (a), (i), and unnumbered paragraphs.
 */
export function segmentContractClauses(
  documentId: string,
  sections: ExtractedSection[],
  pages: ExtractedPage[],
  isDocx: boolean = false
): ExtractedClause[] {
  const clauses: ExtractedClause[] = [];
  let globalSequence = 1;

  // Regex pattern matching hierarchical clause prefixes:
  // e.g. "1.1", "1.1.1", "8(a)", "8(a)(i)", "(a)", "(i)", "1."
  const clausePattern = /^(?:(\d+(?:\.\d+)*)|(\d+\([a-z]\)(?:\([ivx]+\))?)|(\([a-z]\)|\([ivx]+\)))\s+(.*)$/i;

  sections.forEach((sec) => {
    const textLines = sec.textBlocks;
    let currentClauseText: string[] = [];

    const finalizeCurrentClause = () => {
      if (currentClauseText.length === 0) return;

      const rawText = currentClauseText.join('\n').trim();
      if (rawText.length === 0) return;

      // Map page start and page end from page character bounds
      const { pageStart, pageEnd } = mapTextToPages(rawText, pages);

      const seqFormatted = String(globalSequence).padStart(6, '0');
      const stableClauseId = `CLAUSE-${documentId}-${seqFormatted}`;

      clauses.push({
        stableClauseId,
        sectionSequence: sec.sequenceOrder,
        rawText,
        pageStart,
        pageEnd,
        isEstimatedPage: isDocx,
      });

      globalSequence++;
      currentClauseText = [];
    };

    textLines.forEach((line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;

      const isNewClauseHeader = clausePattern.test(trimmedLine);

      if (isNewClauseHeader && currentClauseText.length > 0) {
        finalizeCurrentClause();
      }

      currentClauseText.push(trimmedLine);
    });

    finalizeCurrentClause();
  });

  return clauses;
}

/**
 * Maps a clause's raw text back to the pages it spans.
 */
function mapTextToPages(clauseText: string, pages: ExtractedPage[]): { pageStart: number; pageEnd: number } {
  if (!pages || pages.length === 0) {
    return { pageStart: 1, pageEnd: 1 };
  }

  const snippet = clauseText.substring(0, Math.min(80, clauseText.length)).trim();

  let pageStart = 1;
  let pageEnd = 1;
  let foundStart = false;

  for (const page of pages) {
    if (!foundStart && page.rawText.includes(snippet)) {
      pageStart = page.pageNumber;
      pageEnd = page.pageNumber;
      foundStart = true;
    } else if (foundStart) {
      // Check if tail snippet of clause is in subsequent page
      const tailSnippet = clauseText.substring(Math.max(0, clauseText.length - 80)).trim();
      if (page.rawText.includes(tailSnippet)) {
        pageEnd = page.pageNumber;
        break;
      }
    }
  }

  if (!foundStart) {
    pageStart = 1;
    pageEnd = Math.max(1, pages.length);
  }

  return { pageStart, pageEnd };
}
