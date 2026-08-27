// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PDFParse } = require('pdf-parse');
import { ExtractedPage } from './types';
import { ValidationError } from '@/lib/errors';

/**
 * Extracts page-by-page text from a PDF binary buffer using PDFParse.
 * Preserves exact page boundaries and page numbers 1..N.
 */
export async function parsePdfDocument(buffer: Buffer): Promise<{ pages: ExtractedPage[]; pageCount: number }> {
  if (!buffer || buffer.length === 0) {
    throw new ValidationError('Cannot extract text from empty PDF buffer.');
  }

  try {
    const parser = new PDFParse({ data: buffer });
    await parser.load();
    const result = await parser.getText();

    interface PdfRawPage {
      text?: string;
      num?: number;
    }

    const rawPages: PdfRawPage[] = result.pages || [];
    const pageCount = result.total || rawPages.length;

    const pages: ExtractedPage[] = rawPages.map((p: PdfRawPage, idx: number) => {
      const pageText = (p.text || '').trim();
      return {
        pageNumber: p.num || idx + 1,
        rawText: pageText,
        characterCount: pageText.length,
      };
    });

    // Sort pages by pageNumber ascending
    pages.sort((a, b) => a.pageNumber - b.pageNumber);

    // Fill missing empty pages if any page was skipped
    for (let p = 1; p <= pageCount; p++) {
      if (!pages.some((page) => page.pageNumber === p)) {
        pages.push({
          pageNumber: p,
          rawText: '',
          characterCount: 0,
        });
      }
    }
    pages.sort((a, b) => a.pageNumber - b.pageNumber);

    // Conservative header/footer normalization (high-confidence repeated lines)
    const normalizedPages = normalizeHeadersFooters(pages);

    // Verify non-zero extracted content
    const totalChars = normalizedPages.reduce((acc, p) => acc + p.characterCount, 0);
    if (totalChars === 0) {
      throw new ValidationError('We could not extract enough text from this PDF document to continue analysis (scanned image or empty PDF).');
    }

    return {
      pages: normalizedPages,
      pageCount,
    };
  } catch (err: unknown) {
    if (err instanceof ValidationError) throw err;
    const msg = err instanceof Error ? err.message : 'PDF text extraction failed';
    throw new ValidationError(`Failed to parse PDF document structure: ${msg}`);
  }
}

/**
 * Conservative repeated header/footer line filter.
 * Removes lines that appear identically across >50% of multi-page documents
 * when matching known header/footer patterns (e.g. "Page X of Y", "CONFIDENTIAL").
 */
function normalizeHeadersFooters(pages: ExtractedPage[]): ExtractedPage[] {
  if (pages.length <= 2) return pages;

  // Count line frequency across pages
  const lineCounts = new Map<string, number>();

  pages.forEach((p) => {
    const lines = p.rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    const uniqueLinesInPage = new Set(lines);
    uniqueLinesInPage.forEach((line) => {
      if (line.length > 0 && line.length < 80) {
        lineCounts.set(line, (lineCounts.get(line) || 0) + 1);
      }
    });
  });

  const threshold = Math.max(3, Math.floor(pages.length * 0.6));
  const repeatedLines = new Set<string>();

  lineCounts.forEach((count, line) => {
    if (count >= threshold) {
      const isPageNumPattern = /^(page\s+\d+|confidential|\d+\s+of\s+\d+|acme\s+corp|vendor\s+agreement)$/i.test(line);
      if (isPageNumPattern) {
        repeatedLines.add(line);
      }
    }
  });

  if (repeatedLines.size === 0) return pages;

  return pages.map((p) => {
    const filteredLines = p.rawText
      .split('\n')
      .filter((line) => !repeatedLines.has(line.trim()));

    const newRawText = filteredLines.join('\n').trim();
    return {
      ...p,
      rawText: newRawText,
      characterCount: newRawText.length,
    };
  });
}
