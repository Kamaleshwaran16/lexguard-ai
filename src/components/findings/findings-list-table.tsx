'use client';

import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { RiskBadge } from '@/components/shared/risk-badge';
import { FindingStatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { Button } from '@/components/ui/button';
import { FindingSeverity, FindingStatus } from '@/types';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export interface FindingTableRow {
  id: string;
  reviewId: string;
  category: string;
  issueType: string;
  severity: FindingSeverity;
  confidence: number;
  findingStatement: string;
  status: FindingStatus;
  clauseExcerpt: string;
}

export function FindingsListTable({
  reviewId,
  findings,
}: {
  reviewId: string;
  findings: FindingTableRow[];
}) {
  if (findings.length === 0) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="No findings available yet"
        description="Findings will automatically populate here after a contract document analysis run completes."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Severity</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Finding Summary</TableHead>
          <TableHead>Clause Excerpt Preview</TableHead>
          <TableHead>AI Confidence</TableHead>
          <TableHead>Review Status</TableHead>
          <TableHead className="text-right">Inspect</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {findings.map((finding) => (
          <TableRow key={finding.id}>
            <TableCell>
              <RiskBadge severity={finding.severity} />
            </TableCell>
            <TableCell className="text-xs font-semibold text-slate-300 uppercase tracking-wide">
              {finding.category.replace('_', ' ')}
            </TableCell>
            <TableCell className="font-medium text-white max-w-xs truncate">
              {finding.findingStatement}
            </TableCell>
            <TableCell className="text-xs text-slate-400 italic max-w-xs truncate">
              &ldquo;{finding.clauseExcerpt}&rdquo;
            </TableCell>
            <TableCell className="text-xs font-mono text-slate-300">
              {(finding.confidence * 100).toFixed(0)}%
            </TableCell>
            <TableCell>
              <FindingStatusBadge status={finding.status} />
            </TableCell>
            <TableCell className="text-right">
              <Link href={`/reviews/${reviewId}/findings/${finding.id}`}>
                <Button variant="outline" size="sm" className="h-7 text-xs">
                  <span>Inspect Evidence</span>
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
