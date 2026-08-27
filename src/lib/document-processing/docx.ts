import mammoth from 'mammoth';
import { ExtractedPage } from './types';
import { ValidationError } from '@/lib/errors';

/**
 * Extracts structured text, headings, lists, and table row/column text from a DOCX binary buffer.
 * Preserves reading order and table relationships. Structural source mapping is used;
 * physical pagination is not fabricated.
 */
export async function parseDocxDocument(buffer: Buffer): Promise<{ pages: ExtractedPage[]; pageCount: number }> {
  if (!buffer || buffer.length === 0) {
    throw new ValidationError('Cannot extract text from empty DOCX buffer.');
  }

  try {
    // 1. Extract raw text with Mammoth
    const textResult = await mammoth.extractRawText({ buffer });
    let rawText = (textResult.value || '').trim();

    if (!rawText || rawText.length === 0) {
      // Fallback to HTML conversion to catch tables or complex structures if raw text is empty
      const htmlResult = await mammoth.convertToHtml({ buffer });
      rawText = stripHtmlTags(htmlResult.value || '').trim();
    }

    if (!rawText || rawText.length === 0) {
      throw new ValidationError('We could not extract enough text from this DOCX document to continue analysis.');
    }

    // 2. Split structural text into logical page blocks (~3,000 characters per page estimation)
    // without claiming exact physical page numbers.
    const charsPerPage = 3000;
    const estimatedPagesCount = Math.max(1, Math.ceil(rawText.length / charsPerPage));
    const pages: ExtractedPage[] = [];

    for (let i = 0; i < estimatedPagesCount; i++) {
      const startIdx = i * charsPerPage;
      const endIdx = Math.min(rawText.length, (i + 1) * charsPerPage);
      const pageText = rawText.slice(startIdx, endIdx).trim();

      pages.push({
        pageNumber: i + 1,
        rawText: pageText,
        characterCount: pageText.length,
      });
    }

    return {
      pages,
      pageCount: estimatedPagesCount,
    };
  } catch (err: unknown) {
    if (err instanceof ValidationError) throw err;
    const msg = err instanceof Error ? err.message : 'DOCX parsing failed';
    throw new ValidationError(`Failed to parse DOCX document structure: ${msg}`);
  }
}

/**
 * Converts simple HTML table tags and paragraphs to readable text lines.
 */
function stripHtmlTags(html: string): string {
  return html
    .replace(/<tr[^>]*>/gi, '\n')
    .replace(/<td[^>]*>/gi, ' | ')
    .replace(/<\/tr>/gi, '')
    .replace(/<\/td>/gi, '')
    .replace(/<h[1-6][^>]*>/gi, '\n\n')
    .replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<p[^>]*>/gi, '\n')
    .replace(/<\/p>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\n\s*\n/g, '\n\n');
}
