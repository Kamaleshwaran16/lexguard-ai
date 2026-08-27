import { PageHeader } from '@/components/shared/page-header';
import { ReportPreviewView } from '@/components/reports/report-preview-view';
import { REVIEW_CONFIG } from '@/config/review';

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: reviewId } = await params;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Reviews', href: '/reviews' },
          { label: 'Workspace', href: `/reviews/${reviewId}` },
          { label: 'Report Preview' },
        ]}
        title="Review Report Preview"
        description="Preview and export the structured executive review report artifact."
      />

      <ReportPreviewView
        reviewTitle="Vendor Service Agreement — Acme Corp"
        contractType={REVIEW_CONFIG.primaryScope.contractType}
        profileName={REVIEW_CONFIG.primaryScope.reviewProfile}
        overallRiskScore={undefined}
        riskBand={undefined}
        generatedDate="2026-08-26"
      />
    </div>
  );
}
