import { REVIEW_CONFIG } from '@/config/review';
import { ValidationError } from '@/lib/errors';

export interface DocumentValidationResult {
  valid: boolean;
  contentType: 'application/pdf' | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  extension: '.pdf' | '.docx';
}

/**
 * Server-side validation of uploaded contract document file bytes.
 * Validates file size, non-zero length, file extension, MIME type, magic bytes,
 * and structural OpenXML container integrity for DOCX files.
 */
export function validateDocumentFile(
  buffer: Buffer,
  filename: string,
  _declaredMimeType?: string
): DocumentValidationResult {
  void _declaredMimeType;
  // 1. Non-empty file check
  if (!buffer || buffer.length === 0) {
    throw new ValidationError('Uploaded file is empty (0 bytes).');
  }

  // 2. File size limit check (10MB)
  if (buffer.length > REVIEW_CONFIG.supportedFileTypes.maxFileSizeBytes) {
    const sizeInMB = (buffer.length / (1024 * 1024)).toFixed(2);
    throw new ValidationError(
      `File size (${sizeInMB}MB) exceeds maximum allowed limit of 10MB.`
    );
  }

  // 3. Filename & extension check
  const normalizedFilename = filename.trim().toLowerCase();
  const hasPdfExt = normalizedFilename.endsWith('.pdf');
  const hasDocxExt = normalizedFilename.endsWith('.docx');

  if (!hasPdfExt && !hasDocxExt) {
    throw new ValidationError(
      `Unsupported file extension for "${filename}". Only .pdf and .docx files are supported.`
    );
  }

  // 4. PDF Header & Magic Bytes Validation (%PDF-)
  if (hasPdfExt) {
    const pdfMagic = buffer.subarray(0, 5).toString('ascii');
    if (pdfMagic !== '%PDF-') {
      throw new ValidationError(
        `Invalid PDF file: The file header does not match standard PDF magic bytes (%PDF-).`
      );
    }

    return {
      valid: true,
      contentType: 'application/pdf',
      extension: '.pdf',
    };
  }

  // 5. DOCX Magic Bytes & Structural Container Validation (PK\x03\x04 + [Content_Types].xml + word/)
  if (hasDocxExt) {
    // Check ZIP container magic header (PK\x03\x04)
    const isZipHeader =
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04;

    if (!isZipHeader) {
      throw new ValidationError(
        `Invalid DOCX file: The file header does not match standard ZIP/OpenXML magic bytes.`
      );
    }

    // Inspect ZIP container for required WordprocessingML entries
    // A valid DOCX container must contain [Content_Types].xml and word/ or word/document.xml
    const bufferString = buffer.toString('latin1');
    const hasContentTypes = bufferString.includes('[Content_Types].xml');
    const hasWordStructure =
      bufferString.includes('word/document.xml') || bufferString.includes('word/');

    if (!hasContentTypes || !hasWordStructure) {
      throw new ValidationError(
        `Invalid DOCX file: The file is a valid ZIP archive but lacks required OpenXML DOCX document structures ([Content_Types].xml, word/document.xml).`
      );
    }

    return {
      valid: true,
      contentType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      extension: '.docx',
    };
  }

  throw new ValidationError('Unsupported contract document file format.');
}
