import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { FileBarChart } from 'lucide-react';

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Reports' },
        ]}
        title="Generated Review Reports"
        description="Archive of generated executive PDF and DOCX review artifacts."
      />

      <EmptyState
        icon={FileBarChart}
        title="No review reports generated yet"
        description="Generated review reports will automatically archive here after review decisions are finalized in Phase 11."
      />
    </div>
  );
}
