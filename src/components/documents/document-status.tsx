import * as React from 'react';
import { Clock, Info } from 'lucide-react';

export interface DocumentStatusProps {
  status: 'PENDING' | 'PROCESSING' | 'EXTRACTED' | 'FAILED';
  className?: string;
}

export function DocumentStatus({ status, className = '' }: DocumentStatusProps) {
  // DB status 'PENDING' or 'PROCESSING' maps directly to user-facing label "Queued for Analysis" / "Processing"
  const isQueued = status === 'PENDING' || status === 'PROCESSING';
  const isExtracted = status === 'EXTRACTED';

  return (
    <div className={`space-y-2 ${className}`}>
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
          isQueued
            ? 'bg-amber-500/10 border border-amber-500/20 text-amber-300'
            : isExtracted
            ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
            : 'bg-rose-500/10 border border-rose-500/20 text-rose-300'
        }`}
      >
        <Clock className={`w-3.5 h-3.5 ${isQueued ? 'text-amber-400 animate-pulse' : isExtracted ? 'text-emerald-400' : 'text-rose-400'}`} />
        <span>{isQueued ? 'Queued for Analysis' : isExtracted ? 'Ready for AI Analysis' : 'Document Processing Failed'}</span>
      </div>

      {isQueued && (
        <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300 flex items-start gap-2">
          <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed text-[11px]">
            <strong className="font-semibold">Document Ingested:</strong> Original file is securely stored in private storage. Click &quot;Analyze Document Structure&quot; to extract pages, sections, and clauses.
          </div>
        </div>
      )}

      {isExtracted && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-start gap-2">
          <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed text-[11px]">
            <strong className="font-semibold">Structure Extracted:</strong> Pages, sections, and atomic clauses have been parsed deterministically. Ready for Phase 5 AI risk classification.
          </div>
        </div>
      )}
    </div>
  );
}
