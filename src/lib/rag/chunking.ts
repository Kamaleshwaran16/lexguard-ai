export interface RawLegalSection {
  sectionReference: string;
  text: string;
}

export interface GeneratedChunk {
  sectionReference: string;
  chunkText: string;
  tokenCount: number;
  chunkSequence: number;
}

/**
 * Structural-first legal chunking algorithm.
 * Prioritizes legal structural boundaries (Articles, Sections, Paragraphs).
 * Splits long sections only when token/word limits are exceeded.
 */
export function chunkLegalSource(
  sections: RawLegalSection[],
  targetMaxWords: number = 450,
  overlapWords: number = 50
): GeneratedChunk[] {
  const chunks: GeneratedChunk[] = [];
  let globalSeq = 1;

  for (const sec of sections) {
    const words = sec.text.trim().split(/\s+/);

    if (words.length === 0 || !sec.text.trim()) continue;

    // If section fits within target maximum, keep intact as a single structural chunk
    if (words.length <= targetMaxWords) {
      chunks.push({
        sectionReference: sec.sectionReference,
        chunkText: sec.text.trim(),
        tokenCount: Math.ceil(words.length * 1.3),
        chunkSequence: globalSeq++,
      });
    } else {
      // Structural unit exceeds max words -> Split into sub-chunks with overlap
      let start = 0;
      let partIndex = 1;

      while (start < words.length) {
        const end = Math.min(start + targetMaxWords, words.length);
        const chunkWords = words.slice(start, end);
        const chunkText = chunkWords.join(' ');

        const partRef = words.length > targetMaxWords
          ? `${sec.sectionReference} (Part ${partIndex})`
          : sec.sectionReference;

        chunks.push({
          sectionReference: partRef,
          chunkText: chunkText,
          tokenCount: Math.ceil(chunkWords.length * 1.3),
          chunkSequence: globalSeq++,
        });

        partIndex++;
        if (end >= words.length) break;
        start += targetMaxWords - overlapWords;
      }
    }
  }

  return chunks;
}
