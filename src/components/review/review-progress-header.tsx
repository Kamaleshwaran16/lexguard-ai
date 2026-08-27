'use client';

import React, { useState, useTransition } from 'react';
import { ReviewProgressSummary } from '@/lib/db/human-review';
import { completeReviewServerAction, reopenReviewServerAction } from '@/app/reviews/actions';
import {
  CheckCircle2,
  Lock,
  Unlock,
  AlertTriangle,
  Loader2,
  Clock,
} from 'lucide-react';

interface ReviewProgressHeaderProps {
  progress: ReviewProgressSummary;
  onRefresh?: () => void;
}

export function ReviewProgressHeader({ progress, onRefresh }: ReviewProgressHeaderProps) {
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isCompleted = progress.reviewStatus === 'COMPLETED';
  const isReopened = progress.reviewStatus === 'REOPENED';

  const handleComplete = () => {
    setError(null);
    startTransition(async () => {
      const res = await completeReviewServerAction(progress.reviewId);
      if (res.error) {
        setError(res.error);
      } else if (onRefresh) {
        onRefresh();
      }
    });
  };

  const handleReopenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reopenReason.trim()) return;

    setError(null);
    startTransition(async () => {
      const res = await reopenReviewServerAction(progress.reviewId, reopenReason);
      if (res.error) {
        setError(res.error);
      } else {
        setShowReopenModal(false);
        setReopenReason('');
        if (onRefresh) onRefresh();
      }
    });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4 font-sans text-slate-100">
      {/* Top Status & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          {isCompleted ? (
            <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1.5 uppercase">
              <Lock className="w-3.5 h-3.5 text-emerald-400" /> Locked — Review Completed
            </span>
          ) : isReopened ? (
            <span className="bg-purple-950 text-purple-300 border border-purple-800 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1.5 uppercase">
              <Unlock className="w-3.5 h-3.5 text-purple-400" /> Reopened by Admin
            </span>
          ) : (
            <span className="bg-sky-950 text-sky-300 border border-sky-800 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1.5 uppercase">
              <Clock className="w-3.5 h-3.5 text-sky-400" /> Human Review in Progress
            </span>
          )}

          <div className="text-xs text-slate-400 font-mono">
            {progress.reviewedFindingsCount + progress.reviewedAssessmentsCount} of{' '}
            {progress.totalFindingsCount + progress.totalAssessmentsCount} items reviewed
          </div>
        </div>

        {/* Action Buttons */}
        <div>
          {isCompleted ? (
            <button
              type="button"
              onClick={() => setShowReopenModal(true)}
              className="bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-800 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5"
            >
              <Unlock className="w-3.5 h-3.5" /> Reopen Review (Admin)
            </button>
          ) : (
            <button
              type="button"
              onClick={handleComplete}
              disabled={isPending || !progress.isSatisfiedForCompletion}
              title={progress.canCompleteReason || 'Complete legal review sign-off'}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow"
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Complete Review & Lock Decisions
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-950/60 border border-red-800 rounded-lg text-xs text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Progress Bar & Key Counters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <div className="md:col-span-2 space-y-1.5">
          <div className="flex justify-between font-semibold text-slate-300">
            <span>Overall Review Progress</span>
            <span className="font-mono text-sky-400">{progress.overallProgressPercentage}%</span>
          </div>
          <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800">
            <div
              className="bg-gradient-to-r from-sky-500 to-emerald-400 h-full transition-all duration-500"
              style={{ width: `${progress.overallProgressPercentage}%` }}
            />
          </div>
        </div>

        <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between">
          <div className="text-slate-400 font-medium">Critical Outstanding</div>
          <div className={`font-mono text-sm font-bold ${progress.criticalOutstandingCount > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
            {progress.criticalOutstandingCount}
          </div>
        </div>

        <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 flex items-center justify-between">
          <div className="text-slate-400 font-medium">High Outstanding</div>
          <div className={`font-mono text-sm font-bold ${progress.highOutstandingCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
            {progress.highOutstandingCount}
          </div>
        </div>
      </div>

      {/* Admin Reopen Modal */}
      {showReopenModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleReopenSubmit}
            className="bg-slate-900 border border-slate-800 p-6 rounded-xl max-w-md w-full space-y-4 text-xs"
          >
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <Unlock className="w-4 h-4 text-purple-400" /> Reopen Completed Review
            </h3>
            <p className="text-slate-400 leading-relaxed">
              Reopening a completed review enables decisions to be modified again. An audit log event will be created recording your identity and justification.
            </p>

            <textarea
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="Reason for reopening (e.g. New commercial context)..."
              required
              rows={3}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-slate-200 focus:outline-none focus:border-purple-500"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReopenModal(false)}
                className="px-3.5 py-1.5 text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending || !reopenReason.trim()}
                className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold px-4 py-1.5 rounded-lg transition flex items-center gap-1.5"
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Reopen'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
