# LexGuard AI — REST API Design Specification

> **Document Status:** Implementation-Ready API Specification  
> **Source PRD:** `Docs/LexGuard_AI_Product_Requirements_Document.docx` (v1.0)  
> **Base URL:** `/api/v1`  
> **Format:** JSON (RESTful) & Next.js Server Actions with Zod Validation

---

## 1. Global API Standards & Common Headers

### Headers
* `Content-Type`: `application/json` (or `multipart/form-data` for uploads)
* `Authorization`: `Bearer <jwt_token>` (Supabase Auth JWT)
* `X-Organization-ID`: `<org_uuid>` (Validated against RLS session context)

### Standard Error Response Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request payload",
    "details": [
      { "field": "email", "issue": "Required field missing" }
    ],
    "timestamp": "2026-08-26T17:55:00Z"
  }
}
```

---

## 2. Authentication Server Actions & Routes (Phase 2 Implemented)

### 2.1 `POST /auth/login` (Server Action: `loginAction`)
* **Purpose:** Authenticate user with email and password via Supabase Auth.
* **Authentication:** Public route.
* **Request Payload (FormData):**
  * `email` (string, required)
  * `password` (string, required)
  * `redirectTo` (string, optional)
* **Response:** Redirects to `/dashboard` on success; returns `{ error: string }` on failure.

### 2.2 `POST /auth/signup` (Server Action: `signupAction`)
* **Purpose:** Register new user identity, auto-provision user profile and new tenant organization idempotently.
* **Authentication:** Public route.
* **Request Payload (FormData):**
  * `fullName` (string, required)
  * `email` (string, required)
  * `password` (string, min 8 chars)
  * `confirmPassword` (string, matching password)
* **Response:** Redirects to `/dashboard` on success; returns `{ error: string }` on failure.

### 2.3 `POST /auth/signout` (Server Action: `signoutAction`)
* **Purpose:** Terminate user session and clear auth cookies.
* **Authentication:** Required.
* **Response:** Redirects to `/login`.

---

## 3. Core Resource API Endpoints (Phase 2 Database Service Layer Ready)

### 3.1 `POST /api/reviews`
* **Purpose:** Create a new document review container.
* **Authentication:** Required (`LEGAL_REVIEWER`, `ADMIN`).
* **Database Action:** Inserts row into `public.reviews` (RLS checks `organization_id`).

### 3.2 `GET /api/reviews`
* **Purpose:** List reviews belonging to the user's organization.
* **Authentication:** Required.
* **Database Action:** Queries `public.reviews` (RLS filters by `organization_id`).

### 3.3 `GET /api/reviews/:id`
* **Purpose:** Fetch review metadata, status, overall risk score, and summary counts.
* **Authentication:** Required.
* **Database Action:** Queries `public.reviews` by `id` (RLS prevents cross-tenant leaks).

---

## 4. Document Ingestion Server Actions (Phase 3 Implemented)

### 4.1 Server Action: `createReviewAction`
* **Purpose:** Create a new review container session bound to authenticated user's organization.
* **Authentication:** Required (`LEGAL_REVIEWER`, `ADMIN`).
* **Input (FormData):** `title` (string, min 3 chars), `profileId` (string, optional UUID).
* **Response:** `{ data: { reviewId: string } }` or `{ error: string }`.

### 4.2 Server Action: `uploadDocumentAction`
* **Purpose:** Validate, compute SHA-256 checksum, upload binary to private storage, and create document metadata.
* **Authentication:** Required (`LEGAL_REVIEWER`, `ADMIN`).
* **Input (FormData):** `reviewId` (UUID), `file` (File object, PDF or DOCX, max 10MB).
* **Validation:** Extension check, magic bytes check (`%PDF-` or `PK\x03\x04`), OpenXML structure check (`[Content_Types].xml`), size limit, duplicate checksum check.
* **Response:** `{ data: Document }` or `{ error: string }`.

### 4.3 Server Action: `deleteDocumentAction`
* **Purpose:** Delete object from private Supabase Storage and remove `documents` metadata row.
* **Authentication:** Required (`LEGAL_REVIEWER`, `ADMIN`).
* **Input:** `documentId` (UUID), `reviewId` (UUID).
* **Response:** `{ data: { success: true } }` or `{ error: string }`.

### 4.4 Server Action: `getSignedDownloadUrlAction`
* **Purpose:** Generate temporary 15-minute signed URL for authenticated user document download.
* **Authentication:** Required (`LEGAL_REVIEWER`, `ADMIN`, `AUDITOR`).
* **Input:** `documentId` (UUID).
* **Response:** `{ data: { signedUrl: string } }` or `{ error: string }`.

---

## 5. Document Processing & Intelligence Server Actions (Phase 4 Implemented)

### 5.1 Server Action: `processDocumentAction`
* **Purpose:** Execute deterministic document parsing (PDF/DOCX), section detection, clause segmentation, and dependency-order database persistence (`document_pages`, `document_sections`, `clauses`).
* **Authentication:** Required (`LEGAL_REVIEWER`, `ADMIN`).
* **Input:** `documentId` (UUID), `reviewId` (UUID).
* **Response:** `{ data: DocumentProcessingResult }` or `{ error: string }`.

### 5.2 Server Action: `getDocumentStructureAction`
* **Purpose:** Retrieve extracted document pages, sections, and atomic clauses for workspace preview and evidence inspector.
* **Authentication:** Required (`LEGAL_REVIEWER`, `ADMIN`, `AUDITOR`).
* **Input:** `documentId` (UUID).
* **Response:** `{ data: { document, pages, sections, clauses } }` or `{ error: string }`.


