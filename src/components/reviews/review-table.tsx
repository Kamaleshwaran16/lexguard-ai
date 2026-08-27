import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { RiskBadge } from '@/components/shared/risk-badge';
import { ReviewStatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { Button } from '@/components/ui/button';
import { FileText, ArrowRight, FilePlus } from 'lucide-react';
import Link from 'next/link';

export interface ReviewTableRow {
  id: string;
  title: string;
  contractType: string;
  profileName: string;
  status: 'DRAFT' | 'UPLOADING' | 'PROCESSING' | 'ANALYZED' | 'IN_REVIEW' | 'COMPLETED' | 'FAILED';
  riskBand?: string;
  findingsCount?: number;
  updatedAt: string;
}

export function ReviewListTable({ reviews }: { reviews: ReviewTableRow[] }) {
  if (reviews.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No contract reviews yet"
        description="Upload a vendor service agreement to start a new evidence-grounded risk and compliance analysis."
        primaryAction={
          <Link href="/reviews/new">
            <Button size="sm">
              <FilePlus className="w-4 h-4 mr-1.5" />
              Create New Review
            </Button>
          </Link>
        }
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Document Review</TableHead>
          <TableHead>Contract Type</TableHead>
          <TableHead>Review Profile</TableHead>
          <TableHead>Risk Severity</TableHead>
          <TableHead>Findings</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Updated</TableHead>
          <TableHead className="text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reviews.map((rev) => (
          <TableRow key={rev.id}>
            <TableCell className="font-medium text-white">{rev.title}</TableCell>
            <TableCell className="text-xs text-slate-400">{rev.contractType}</TableCell>
            <TableCell className="text-xs text-slate-400">{rev.profileName}</TableCell>
            <TableCell>
              {rev.riskBand ? <RiskBadge severity={rev.riskBand} /> : <span className="text-xs text-slate-500">—</span>}
            </TableCell>
            <TableCell className="text-xs text-slate-300 font-mono">{rev.findingsCount ?? 0}</TableCell>
            <TableCell>
              <ReviewStatusBadge status={rev.status} />
            </TableCell>
            <TableCell className="text-xs text-slate-400">{rev.updatedAt}</TableCell>
            <TableCell className="text-right">
              <Link href={`/reviews/${rev.id}`}>
                <Button variant="ghost" size="sm" className="h-7 text-xs">
                  <span>Open</span>
                  <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
