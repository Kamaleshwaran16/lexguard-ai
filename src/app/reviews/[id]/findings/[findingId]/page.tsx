import { PageHeader } from '@/components/shared/page-header';
import { FindingEvidencePane } from '@/components/findings/finding-evidence-pane';

export default async function FindingDetailPage({
  params,
}: {
  params: Promise<{ id: string; findingId: string }>;
}) {
  const { id: reviewId, findingId } = await params;

  // Placeholder demonstration finding structure representing Phase 1 design blueprint
  const sampleFinding = {
    id: findingId,
    category: 'data_protection',
    issueType: 'compliance_gap',
    severity: 'HIGH',
    confidence: 0.89,
    findingStatement: 'Missing mandatory 24-hour breach notification requirement',
    rationale:
      'The vendor agreement specifies data incident notification "without undue delay" which lacks an explicit temporal bound under GDPR Article 33 baseline standards.',
    recommendation:
      'Require vendor to provide written notification within twenty-four (24) hours of becoming aware of any Security Incident.',
    status: 'NEW',
    clauseId: 'CLAUSE-DOC01-018',
    pageNumber: 14,
    clauseText:
      '14.2 Incident Notification: Vendor shall notify Customer of any data security incidents affecting Customer Personal Data without undue delay following confirmation of such incident.',
    knowledgeSourceTitle: 'EU General Data Protection Regulation (GDPR)',
    knowledgeSectionRef: 'Article 33(1) — Notification of a personal data breach',
    knowledgeExcerpt:
      'In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the breach...',
    remediationDraft:
      '14.2 Incident Notification: Vendor shall notify Customer in writing within twenty-four (24) hours of becoming aware of any actual or suspected Security Incident affecting Customer Personal Data.',
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Reviews', href: '/reviews' },
          { label: 'Workspace', href: `/reviews/${reviewId}` },
          { label: 'Findings', href: `/reviews/${reviewId}/findings` },
          { label: `Finding ${findingId.substring(0, 8)}` },
        ]}
        title="Contract Evidence & Decision Inspector"
        description="Side-by-side inspection of exact contract clause language vs retrieved compliance knowledge."
      />

      <FindingEvidencePane finding={sampleFinding} />
    </div>
  );
}
