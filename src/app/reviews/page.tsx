import Link from 'next/link';
import { PageHeader } from '@/components/shared/page-header';
import { ReviewListTable, ReviewTableRow } from '@/components/reviews/review-table';
import { Button } from '@/components/ui/button';
import { FilePlus } from 'lucide-react';

export default function ReviewsPage() {
  const reviews: ReviewTableRow[] = [];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Reviews' },
        ]}
        title="Contract Reviews"
        description="View and manage all first-pass legal risk and compliance reviews."
        actions={
          <Link href="/reviews/new">
            <Button variant="primary" size="md">
              <FilePlus className="w-4 h-4 mr-1.5" />
              Create New Review
            </Button>
          </Link>
        }
      />

      <ReviewListTable reviews={reviews} />
    </div>
  );
}
