import { ExtractedPage, ExtractedSection } from './types';

/**
 * Deterministically identifies legal document section headings across extracted pages.
 */
export function detectDocumentSections(pages: ExtractedPage[]): ExtractedSection[] {
  const fullDocumentText = pages.map((p) => p.rawText).join('\n\n');
  const lines = fullDocumentText.split('\n').map((l) => l.trim()).filter(Boolean);

  // Regex pattern matching major legal section headers:
  // e.g., "SECTION 1. DEFINITIONS", "ARTICLE II — CONFIDENTIALITY", "12. INDEMNIFICATION", "1. DEFINITIONS"
  const majorSectionRegex = /^(?:(SECTION|ARTICLE|SCHEDULE|EXHIBIT)\s+([0-9A-ZIVX]+)|(\d+))\s*[\.\:\—\-]?\s*(.*)$/i;

  const rawSections: { sectionNumber: string | null; headingTitle: string; textLines: string[] }[] = [];
  let currentSection: { sectionNumber: string | null; headingTitle: string; textLines: string[] } | null = null;

  lines.forEach((line) => {
    // Check if line looks like a major section heading (short line, matches major heading pattern)
    if (line.length < 100) {
      const match = line.match(majorSectionRegex);
      if (match) {
        const prefixKeyword = match[1] || '';
        const prefixNum = match[2] || match[3] || '';
        let titleCandidate = match[4] ? match[4].trim() : '';

        // Avoid false positives if title candidate contains clause action verbs
        const containsClauseVerb = /\b(shall|agrees|warrants|means|provides|hereby|includes|may)\b/i.test(titleCandidate);

        if (!containsClauseVerb) {
          // Formulate section number
          let sectionNumber: string | null = null;
          if (prefixKeyword && prefixNum) {
            sectionNumber = `${prefixKeyword.toUpperCase()} ${prefixNum}`;
          } else if (prefixNum) {
            sectionNumber = prefixNum;
          }

          // Formulate heading title
          if (!titleCandidate && sectionNumber) {
            titleCandidate = sectionNumber;
          } else if (!titleCandidate) {
            titleCandidate = 'Untitled Section';
          }

          if (currentSection) {
            rawSections.push(currentSection);
          }
          currentSection = {
            sectionNumber,
            headingTitle: titleCandidate,
            textLines: [],
          };
          return;
        }
      }
    }

    // Append body line to current section
    if (!currentSection) {
      currentSection = {
        sectionNumber: null,
        headingTitle: 'GENERAL PROVISIONS',
        textLines: [],
      };
    }
    currentSection.textLines.push(line);
  });

  if (currentSection) {
    rawSections.push(currentSection);
  }

  // Fallback if no sections were detected
  if (rawSections.length === 0) {
    rawSections.push({
      sectionNumber: null,
      headingTitle: 'GENERAL PROVISIONS',
      textLines: lines,
    });
  }

  // Format into ExtractedSection array with sequenceOrder
  return rawSections.map((sec, idx) => ({
    sectionNumber: sec.sectionNumber,
    headingTitle: sec.headingTitle,
    sequenceOrder: idx + 1,
    textBlocks: sec.textLines,
  }));
}
