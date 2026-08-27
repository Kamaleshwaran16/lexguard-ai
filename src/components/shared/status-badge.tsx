import * as React from 'react';
import { ReviewStatus, FindingStatus } from '@/types';
import { cn } from '@/lib/utils';
import { CheckCircle2, Clock, Edit3, AlertCircle, Eye, ArrowUpRight, XCircle } from 'lucide-react';

export function ReviewStatusBadge({ status, className }: { status: ReviewStatus; className?: string }) {
  const configs: Record<ReviewStatus, { label: string; style: string; icon: React.ComponentType<{ className?: string }> }> = {
    DRAFT: { label: 'Draft', style: 'bg-slate-800 text-slate-300 border-slate-700', icon: Clock },
    UPLOADING: { label: 'Uploading', style: 'bg-blue-500/10 text-blue-400 border-blue-500/20', icon: Clock },
    PROCESSING: { label: 'Processing', style: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: Clock },
    ANALYZED: { label: 'Analyzed', style: 'bg-purple-500/10 text-purple-400 border-purple-500/20', icon: Eye },
    IN_REVIEW: { label: 'Under Review', style: 'bg-blue-500/10 text-blue-400 border-blue-500/20', icon: Eye },
    COMPLETED: { label: 'Completed', style: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', icon: CheckCircle2 },
    FAILED: { label: 'Failed', style: 'bg-rose-500/10 text-rose-400 border-rose-500/20', icon: AlertCircle },
  };

  const config = configs[status] || { label: status, style: 'bg-slate-800 text-slate-300 border-slate-700', icon: Clock };
  const Icon = config.icon;

  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium', config.style, className)}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{config.label}</span>
    </span>
  );
}

export function FindingStatusBadge({ status, className }: { status: FindingStatus; className?: string }) {
  const configs: Record<FindingStatus, { label: string; style: string; icon: React.ComponentType<{ className?: string }> }> = {
    NEW: { label: 'Unreviewed', style: 'bg-blue-500/10 text-blue-400 border-blue-500/20', icon: Clock },
    IN_REVIEW: { label: 'In Review', style: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: Eye },
    CONFIRMED: { label: 'Confirmed', style: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', icon: CheckCircle2 },
    DISMISSED: { label: 'Dismissed', style: 'bg-slate-800 text-slate-400 border-slate-700', icon: XCircle },
    EDITED: { label: 'Edited', style: 'bg-purple-500/10 text-purple-400 border-purple-500/20', icon: Edit3 },
    ESCALATED: { label: 'Escalated', style: 'bg-rose-500/10 text-rose-400 border-rose-500/20', icon: ArrowUpRight },
  };

  const config = configs[status] || { label: status, style: 'bg-slate-800 text-slate-400 border-slate-700', icon: Clock };
  const Icon = config.icon;

  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium', config.style, className)}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{config.label}</span>
    </span>
  );
}
