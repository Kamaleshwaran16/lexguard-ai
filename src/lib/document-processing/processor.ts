import { SupabaseClient } from '@supabase/supabase-js';
import { retrieveSourceDocumentBuffer } from './retrieval';
import { parsePdfDocument } from './pdf';
import { parseDocxDocument } from './docx';
import { detectDocumentSections } from './sections';
import { segmentContractClauses } from './clauses';
import { saveDocumentStructure, markDocumentProcessingFailed } from '@/lib/db/document-structure';
import { DocumentProcessingResult, ExtractedPage } from './types';
import { logger } from '@/lib/logger';

/**
 * Orchestrates deterministic document processing pipeline:
 * Secure Retrieval -> Text Extraction (PDF/DOCX) -> Section Detection -> Clause Segmentation -> Idempotent Persistence.
 */
export async function processDocumentPipeline(
  supabase: SupabaseClient,
  documentId: string
): Promise<DocumentProcessingResult> {
  const startTime = Date.now();

  logger.info('Starting document intelligence processing pipeline', { documentId });

  try {
    // 1. Secure Source Retrieval
    const { document: doc, buffer } = await retrieveSourceDocumentBuffer(supabase, documentId);

    // 2. Format-Specific Parsing
    const isPdf = doc.contentType.includes('pdf') || doc.filename.toLowerCase().endsWith('.pdf');
    const isDocx = doc.contentType.includes('wordprocessingml') || doc.filename.toLowerCase().endsWith('.docx');

    let pages: ExtractedPage[] = [];
    let pageCount = 0;

    if (isPdf) {
      const pdfResult = await parsePdfDocument(buffer);
      pages = pdfResult.pages;
      pageCount = pdfResult.pageCount;
    } else if (isDocx) {
      const docxResult = await parseDocxDocument(buffer);
      pages = docxResult.pages;
      pageCount = docxResult.pageCount;
    } else {
      throw new Error(`Unsupported document content type: ${doc.contentType}`);
    }

    // 3. Section Heading Detection
    const sections = detectDocumentSections(pages);

    // 4. Clause Segmentation & Stable Clause IDs
    const clauses = segmentContractClauses(documentId, sections, pages, isDocx);

    // 5. Dependency-Order Idempotent Database Persistence (clauses -> sections -> pages)
    await saveDocumentStructure(supabase, documentId, pages, sections, clauses);

    const durationMs = Date.now() - startTime;

    logger.info('Document processing pipeline completed successfully', {
      documentId,
      pageCount,
      sectionCount: sections.length,
      clauseCount: clauses.length,
      durationMs,
      status: 'EXTRACTED',
    });

    return {
      documentId,
      pageCount,
      sectionCount: sections.length,
      clauseCount: clauses.length,
      status: 'EXTRACTED',
      durationMs,
    };
  } catch (err: unknown) {
    const durationMs = Date.now() - startTime;
    const errorMsg = err instanceof Error ? err.message : 'Unknown document processing error';

    logger.error('Document processing pipeline failed', err, { documentId, durationMs });

    // Mark status as FAILED in database
    await markDocumentProcessingFailed(supabase, documentId, errorMsg);

    return {
      documentId,
      pageCount: 0,
      sectionCount: 0,
      clauseCount: 0,
      status: 'FAILED',
      durationMs,
      error: errorMsg,
    };
  }
}
