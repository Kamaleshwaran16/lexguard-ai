import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Clause } from '@/types';
import { ReviewStatusBadge } from '@/components/shared/status-badge';
import { DocumentFileCard } from '@/components/documents/document-file-card';
import { DocumentUpload } from '@/components/documents/document-upload';
import { DocumentAnalysisTrigger } from '@/components/documents/document-analysis-trigger';
import { DocumentStructurePreview, DocumentSectionInfo } from '@/components/documents/document-structure-preview';
import { ClauseInspector } from '@/components/documents/clause-inspector';
import { ComplianceWorkspace } from '@/components/compliance/compliance-workspace';
import { RiskWorkspace } from '@/components/risk/risk-workspace';
import { ReviewProgressHeader } from '@/components/review/review-progress-header';
import { ReviewHistoryPanel } from '@/components/review/review-history-panel';
import { REVIEW_CONFIG } from '@/config/review';
import { createClient } from '@/lib/supabase/server';
import { getReviewById } from '@/lib/db/reviews';
import { listDocumentsForReview } from '@/lib/db/documents';
import { getDocumentPages, getDocumentSections, getDocumentClauses } from '@/lib/db/document-structure';
import { getReviewProgress, getReviewHistory } from '@/lib/db/human-review';
import { FileText, ListFilter, UploadCloud, ShieldCheck, ShieldAlert, History } from 'lucide-react';

export default async function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: reviewId } = await params;

  const supabase = await createClient();

  let review;
  let documents = [];
  let pages: unknown[] = [];
  let sections: DocumentSectionInfo[] = [];
  let clauses: Clause[] = [];
  let reviewProgress;
  let reviewHistory = [];

  try {
    review = await getReviewById(supabase, reviewId);
    documents = await listDocumentsForReview(supabase, reviewId);
    reviewProgress = await getReviewProgress(supabase, reviewId);
    reviewHistory = await getReviewHistory(supabase, reviewId);

    if (documents.length > 0) {
      const docId = documents[0].id;
      [pages, sections, clauses] = await Promise.all([
        getDocumentPages(supabase, docId),
        getDocumentSections(supabase, docId),
        getDocumentClauses(supabase, docId),
      ]);
    }
  } catch {
    notFound();
  }

  const primaryDocument = documents[0] || null;
  const isExtracted = primaryDocument?.processingStatus === 'EXTRACTED';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Reviews', href: '/reviews' },
          { label: review.title },
        ]}
        title={review.title}
        description="Unified human review and legal decision dashboard."
        actions={
          <div className="flex items-center gap-2">
            <ReviewStatusBadge status={review.status} />
            <Link href={`/reviews/${reviewId}/findings`}>
              <Button variant="outline" size="sm">
                <ListFilter className="w-4 h-4 mr-1.5" />
                View Findings Matrix
              </Button>
            </Link>
          </div>
        }
      />

      {/* Phase 10 Human Review Progress & Sign-off Header */}
      <ReviewProgressHeader progress={reviewProgress} />

      {/* Review Header Metadata Card */}
      <Card className="bg-slate-900/80 border-slate-800">
        <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-400 font-medium">Contract Type</span>
            <div className="text-sm font-semibold text-white mt-0.5">{REVIEW_CONFIG.primaryScope.contractType}</div>
          </div>
          <div>
            <span className="text-slate-400 font-medium">Review Profile</span>
            <div className="text-sm font-semibold text-blue-400 mt-0.5">{REVIEW_CONFIG.primaryScope.reviewProfile}</div>
          </div>
          <div>
            <span className="text-slate-400 font-medium">Jurisdiction Baseline</span>
            <div className="text-sm font-semibold text-slate-200 mt-0.5">US-Delaware + EU-GDPR</div>
          </div>
          <div>
            <span className="text-slate-400 font-medium">Deterministic Overall Risk</span>
            <div className="text-sm font-semibold text-amber-400 mt-0.5 font-mono">
              {review.overallRiskScore !== null && review.overallRiskScore !== undefined
                ? `${review.overallRiskScore.toFixed(1)} / 100 (${review.riskBand || 'LOW'})`
                : 'Uncalculated (0.0 / 100)'}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Primary Uploaded Contract File Section */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-400" />
          <span>Uploaded Contract Document</span>
        </h2>

        {primaryDocument ? (
          <div className="space-y-4">
            <DocumentFileCard document={primaryDocument} />

            {/* Document Structure Analysis Trigger */}
            <Card className="bg-slate-900/40 border-slate-800">
              <CardContent className="p-4">
                <DocumentAnalysisTrigger
                  documentId={primaryDocument.id}
                  reviewId={reviewId}
                  isExtracted={isExtracted}
                />
              </CardContent>
            </Card>
          </div>
        ) : (
          <Card className="bg-slate-900/60 border-slate-800">
            <CardHeader className="py-4">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-blue-400" />
                <span>No Contract File Uploaded Yet</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DocumentUpload reviewId={reviewId} />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Extracted Document Structure Preview & Workspaces */}
      {isExtracted && primaryDocument && (
        <div className="space-y-8">
          {/* Document Structural Preview */}
          <DocumentStructurePreview
            pageCount={pages.length || primaryDocument.pageCount || 1}
            sections={sections}
            clauseCount={clauses.length}
          />

          {/* Clause Intelligence Inspector */}
          <ClauseInspector clauses={clauses} />

          {/* Phase 7 Evidence-Grounded Compliance Analysis Workspace */}
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
              <span>Phase 7 — Requirement Coverage Assessment Workspace</span>
            </h2>

            <ComplianceWorkspace reviewId={reviewId} documentId={primaryDocument.id} />
          </div>

          {/* Phase 8 Deterministic Risk Engine Workspace */}
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-400" />
              <span>Phase 8 — Risk Detection & Deterministic Risk Engine Workspace</span>
            </h2>

            <RiskWorkspace
              reviewId={reviewId}
              documentId={primaryDocument.id}
              initialRiskScore={review.overallRiskScore}
              initialRiskBand={review.riskBand}
              initialCategoryScores={review.categoryScores}
              initialDominantTriggers={review.dominantRiskTriggers}
              initialScoringVersion={review.scoringVersion}
            />
          </div>

          {/* Phase 10 Human Review Decision History Timeline */}
          <div className="space-y-4 pt-4 border-t border-slate-800">
            <h2 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <History className="w-4 h-4 text-purple-400" />
              <span>Phase 10 — Human Review Audit History</span>
            </h2>

            <ReviewHistoryPanel history={reviewHistory} />
          </div>
        </div>
      )}
    </div>
  );
}
