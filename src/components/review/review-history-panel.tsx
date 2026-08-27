'use client';

import React from 'react';
import { ReviewerActionRecord } from '@/lib/db/human-review';
import { History, CheckCircle2, XCircle, Edit3, Flag, Lock, Unlock, MessageSquare } from 'lucide-react';

interface ReviewHistoryPanelProps {
  history: ReviewerActionRecord[];
}

export function ReviewHistoryPanel({ history }: ReviewHistoryPanelProps) {
  const getActionIcon = (action: ReviewerActionRecord['action']) => {
    switch (action) {
      case 'CONFIRM':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      case 'DISMISS':
        return <XCircle className="w-3.5 h-3.5 text-slate-400" />;
      case 'EDIT_SEVERITY':
        return <Edit3 className="w-3.5 h-3.5 text-purple-400" />;
      case 'FLAG':
        return <Flag className="w-3.5 h-3.5 text-amber-400" />;
      case 'COMPLETE_REVIEW':
        return <Lock className="w-3.5 h-3.5 text-emerald-400" />;
      case 'REOPEN_REVIEW':
        return <Unlock className="w-3.5 h-3.5 text-purple-400" />;
      case 'ADD_COMMENT':
      default:
        return <MessageSquare className="w-3.5 h-3.5 text-sky-400" />;
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4 font-sans text-slate-100">
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 text-slate-200 font-bold text-xs">
        <History className="w-4 h-4 text-purple-400" />
        <span>Append-Only Reviewer Decision Audit History</span>
      </div>

      {history.length === 0 ? (
        <div className="py-6 text-center text-slate-500 text-xs italic">
          No reviewer decisions recorded yet.
        </div>
      ) : (
        <div className="relative border-l border-slate-800 ml-3 space-y-4 pl-4 text-xs">
          {history.map((record) => (
            <div key={record.id} className="relative space-y-1">
              <div className="absolute -left-[23px] top-0.5 p-1 bg-slate-950 border border-slate-800 rounded-full">
                {getActionIcon(record.action)}
              </div>

              <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
                <span className="font-semibold text-slate-200">
                  {record.reviewerName || 'Reviewer'} ({record.action})
                </span>
                <span>{new Date(record.createdAt).toLocaleString()}</span>
              </div>

              {record.previousSeverity && record.newSeverity && (
                <div className="text-slate-300">
                  Severity Rating Changed:{' '}
                  <span className="font-mono text-slate-400 line-through">{record.previousSeverity}</span> ➔{' '}
                  <span className="font-mono font-bold text-purple-300">{record.newSeverity}</span>
                </div>
              )}

              {record.reviewerComment && (
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-slate-300 italic">
                  &quot;{record.reviewerComment}&quot;
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
