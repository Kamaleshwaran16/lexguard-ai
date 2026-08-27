import { PageHeader } from '@/components/shared/page-header';
import { FindingsFilter } from '@/components/findings/findings-filter';
import { FindingsListTable, FindingTableRow } from '@/components/findings/findings-list-table';
import { createClient } from '@/lib/supabase/server';
import { getRiskFindingsByReviewId } from '@/lib/db/risk';

export default async function FindingsWorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: reviewId } = await params;
  const supabase = await createClient();

  const rawFindings = await getRiskFindingsByReviewId(supabase, reviewId);

  const findings: FindingTableRow[] = rawFindings.map((f) => ({
    id: f.id,
    reviewId: f.reviewId,
    category: f.category,
    issueType: f.issueType,
    severity: f.severity,
    confidence: f.confidence,
    findingStatement: f.findingStatement,
    status: f.status,
    clauseExcerpt: f.rationale || f.findingStatement,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Reviews', href: '/reviews' },
          { label: 'Workspace', href: `/reviews/${reviewId}` },
          { label: 'Findings Matrix' },
        ]}
        title="Potential Risk & Compliance Findings Matrix"
        description="Filter and inspect AI-surfaced issue observations before confirming human legal decisions."
      />

      <FindingsFilter />

      <FindingsListTable reviewId={reviewId} findings={findings} />
    </div>
  );
}
