import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/empty-state';
import { BookOpen } from 'lucide-react';

export interface KnowledgeSourceRow {
  id: string;
  title: string;
  authority: string;
  jurisdiction: string;
  documentType: string;
  version: string;
  effectiveDate: string;
  status: 'ACTIVE' | 'DRAFT' | 'DEPRECATED';
}

export function KnowledgeSourceList({ sources }: { sources: KnowledgeSourceRow[] }) {
  if (sources.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No knowledge sources configured"
        description="Knowledge sources will appear here after Phase 6 compliance knowledge base implementation."
      />
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Knowledge Source Title</TableHead>
          <TableHead>Authority</TableHead>
          <TableHead>Jurisdiction</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Version</TableHead>
          <TableHead>Effective Date</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sources.map((src) => (
          <TableRow key={src.id}>
            <TableCell className="font-medium text-white">{src.title}</TableCell>
            <TableCell className="text-xs text-slate-400">{src.authority}</TableCell>
            <TableCell className="text-xs text-slate-300 font-mono">{src.jurisdiction}</TableCell>
            <TableCell className="text-xs text-slate-400">{src.documentType}</TableCell>
            <TableCell className="text-xs font-mono text-slate-300">{src.version}</TableCell>
            <TableCell className="text-xs text-slate-400">{src.effectiveDate}</TableCell>
            <TableCell>
              <Badge variant={src.status === 'ACTIVE' ? 'success' : 'secondary'}>
                {src.status}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
