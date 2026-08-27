import { Card, CardContent } from '@/components/ui/card';
import { RiskBadge } from '@/components/shared/risk-badge';
import { ReviewStatusBadge } from '@/components/shared/status-badge';
import { FileText, Calendar, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export interface ReviewSummaryCardProps {
  id: string;
  title: string;
  contractType: string;
  profileName: string;
  status: 'DRAFT' | 'UPLOADING' | 'PROCESSING' | 'ANALYZED' | 'IN_REVIEW' | 'COMPLETED' | 'FAILED';
  overallRiskScore?: number;
  riskBand?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  createdAt: string;
}

export function ReviewSummaryCard({
  id,
  title,
  contractType,
  status,
  overallRiskScore,
  riskBand,
  createdAt,
}: ReviewSummaryCardProps) {
  return (
    <Card className="hover:border-slate-700 transition-colors group">
      <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span>{contractType}</span>
            </div>
            <h4 className="text-sm font-semibold text-white group-hover:text-blue-400 transition-colors line-clamp-1">
              {title}
            </h4>
          </div>
          <ReviewStatusBadge status={status} />
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-800/60 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            {riskBand ? (
              <RiskBadge severity={riskBand} />
            ) : (
              <span className="text-[11px] text-slate-500 italic">No score calculated</span>
            )}
            {overallRiskScore !== undefined && (
              <span className="font-mono text-xs text-slate-300 font-medium">({overallRiskScore}/100)</span>
            )}
          </div>

          <div className="flex items-center gap-1 text-[11px] text-slate-500">
            <Calendar className="w-3 h-3" />
            <span>{createdAt}</span>
          </div>
        </div>

        <div className="pt-2">
          <Link
            href={`/reviews/${id}`}
            className="text-xs font-medium text-blue-400 hover:text-blue-300 flex items-center justify-end gap-1"
          >
            <span>Open Review Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
