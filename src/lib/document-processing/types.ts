export interface ExtractedPage {
  pageNumber: number;
  rawText: string;
  characterCount: number;
}

export interface ExtractedSection {
  sectionNumber: string | null;
  headingTitle: string;
  sequenceOrder: number;
  textBlocks: string[];
}

export interface ExtractedClause {
  stableClauseId: string;
  sectionSequence: number;
  rawText: string;
  pageStart: number;
  pageEnd: number;
  isEstimatedPage?: boolean;
}

export interface DocumentProcessingResult {
  documentId: string;
  pageCount: number;
  sectionCount: number;
  clauseCount: number;
  status: 'EXTRACTED' | 'FAILED';
  durationMs: number;
  error?: string;
}
