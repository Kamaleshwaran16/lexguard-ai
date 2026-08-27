# LexGuard AI — Document Ingestion & Storage Architecture

> **Document Status:** Implementation Specification  
> **Phase:** Phase 3 — Document Ingestion & Storage Subsystem Complete  
> **Source PRD:** `Docs/LexGuard_AI_Product_Requirements_Document.docx` (v1.0)

---

## 1. Subsystem Overview

The **Document Ingestion & Storage Subsystem** provides secure file dropzone handling, server-side content & magic-byte validation, SHA-256 checksum calculation, private object storage persistence, metadata registration, and secure temporary download access for uploaded contract documents.

```
Authenticated User (Browser)
        │
        ▼  Multipart Upload (FormData)
[ Server Action: uploadDocumentAction ]
        │
        ▼
[ Server Validation ] ──► Check extension (.pdf / .docx)
        │             ──► Check file size (<= 10MB) & non-zero length
        │             ──► Verify magic bytes (%PDF- / PK\x03\x04)
        │             ──► Verify OpenXML container structure ([Content_Types].xml, word/)
        │
        ▼
[ SHA-256 Checksum ]  ──► Compute 64-char digest from raw buffer
        │             ──► Check for duplicate upload within review
        │
        ▼
[ Private Storage ]   ──► Upload to Supabase Bucket 'lexguard-documents'
        │                 Path: private/organization/<orgId>/reviews/<reviewId>/documents/<docId>/<docId>.<ext>
        │
        ▼
[ DB Metadata Insert] ──► Create row in public.documents (processing_status = 'PENDING')
        │                 [ Rollback: Delete storage object if DB insert fails ]
        ▼
[ User Interface ]    ──► Status Badge: "Queued for Analysis" (Mapped to DB state PENDING)
```

---

## 2. Supported Formats & Constraints

| Dimension | Specification | Enforced At |
| :--- | :--- | :--- |
| **Primary Scope** | Commercial Vendor Service Agreement | UI & Review Profile Default |
| **Allowed Formats** | PDF (`.pdf`), Word (`.docx`) | Client Dropzone & Server Validation |
| **Allowed MIME Types** | `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | Server Content Header Verification |
| **Maximum File Size** | **10 MB** (`10,485,760 bytes`) | Configured in `src/config/review.ts` |
| **Minimum File Size** | **> 0 bytes** (Non-empty check) | Server Validation (`validation.ts`) |

---

## 3. Server Validation & Security Controls

### 3.1 PDF Validation Rule (%PDF-)
- Inspects first 5 bytes of raw file buffer.
- Must match ASCII header `%PDF-`.
- Mismatched files or text files renamed to `.pdf` are rejected immediately.

### 3.2 DOCX Container Validation Rule (PK\x03\x04 + OpenXML Structure)
- Inspects first 4 bytes for standard ZIP container magic header `PK\x03\x04` (`0x50 0x4b 0x03 0x04`).
- **Container Structure Verification:** Inspects ZIP container entries for mandatory OpenXML structures:
  - `[Content_Types].xml`
  - `word/document.xml` or `word/`
- **Generic ZIP Rejection (Assertion DOC-SEC-13):** A generic ZIP archive (e.g. containing `foo.txt`) that lacks WordprocessingML structures is rejected with a `ValidationError`.

### 3.3 Untrusted File Sandboxing
- Uploaded contract files are treated as untrusted binary blobs.
- No embedded code, macros, or Javascript inside PDF/DOCX containers are executed.
- User-supplied filenames are stripped from storage key generation to prevent path traversal attacks.

---

## 4. Server-Side Checksum & Duplicate Detection

- **Algorithm:** SHA-256 digest computed from the raw uploaded `Buffer` using `crypto.createHash('sha256')`.
- **Duplicate Detection:** Queries `public.documents` for existing records with matching `review_id` and `sha256_checksum`.
- **Duplicate Response:** If a matching checksum exists within the review session, the upload is rejected with user-friendly alert message (`Document already uploaded for this review`).

---

## 5. Private Object Storage Architecture

- **Bucket Name:** `lexguard-documents` (Private Supabase Storage Bucket, public access disabled).
- **Key Hierarchy:**
  ```text
  private/
    organization/<organizationId>/
      reviews/<reviewId>/
        documents/<documentId>/<documentId>.<extension>
  ```
- **Signed URL Access:** Public HTTP access is blocked. Authorized users obtain short-lived **15-minute temporary signed URLs** generated via `getSignedDocumentUrl()`.
- **Authorization Boundary:** Session context, organization membership, review ownership, and document ownership are verified server-side before generating signed download URLs.

---

## 6. Processing Status Lifecycle

- **Database State:** `processing_status = 'PENDING'` (from `CHECK (processing_status IN ('PENDING', 'EXTRACTED', 'FAILED'))`).
- **User-Facing UI Label:** **`Queued for Analysis`**
- **Clarification:** `PENDING` in the database maps 1-to-1 with the user-facing UI badge label `Queued for Analysis`. Zero additional database enum values are required.

---

## 7. Failure Safety & Partial Rollback Handling

If database record creation fails after binary upload to Supabase Storage:
1. The error is caught in `ingestDocumentPipeline()`.
2. Storage cleanup hook `deleteDocumentObject()` removes the uploaded object from the `lexguard-documents` bucket.
3. A structured error is returned to the user without leaving orphaned storage objects.

---

## 8. Phase 4 Integration Point (Document Intelligence Contract)

Phase 3 produces the exact entry state required for Phase 4 (Document Intelligence Engine):

```text
[ public.documents record ] ──► status = 'PENDING'
                                storage_key = "private/organization/.../doc.pdf"
                                        │
                                        ▼ (Phase 4 Trigger)
                                Fetch Binary Buffer from Storage
                                        │
                                        ├── Extract Pages ──► Insert public.document_pages
                                        ├── Extract Sections ──► Insert public.document_sections
                                        └── Segment Clauses ──► Insert public.clauses
```

Phase 3 preserves complete separation between raw document ingestion and downstream text extractions.

---

## 9. Test Suite Verification Metrics

Automated test suite [`tests/document_ingestion_test.ts`](file:///e:/Project%201/tests/document_ingestion_test.ts) verifies **12/12 document ingestion assertions**:
- `DOC-SEC-01`: PDF magic bytes `%PDF-` validation.
- `DOC-SEC-02`: DOCX magic bytes `PK\x03\x04` & OpenXML container validation.
- `DOC-SEC-03`: Empty file rejection.
- `DOC-SEC-04`: Oversized file (>10MB) rejection.
- `DOC-SEC-05`: Unsupported extension rejection.
- `DOC-SEC-06`: Mismatched header content rejection.
- `DOC-SEC-07`: Tenant-scoped storage key generation.
- `DOC-SEC-09`: Path traversal prevention in storage keys.
- `DOC-SEC-10`: SHA-256 checksum accuracy.
- `DOC-SEC-11`: Partial failure cleanup rollback interface.
- `DOC-SEC-12`: Duplicate document checksum lookup query.
- `DOC-SEC-13`: Generic ZIP file lacking OpenXML structure rejection.
