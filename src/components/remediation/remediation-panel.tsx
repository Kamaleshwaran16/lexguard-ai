'use client';

import React, { useState, useTransition } from 'react';
import { Remediation, RemediationStatus } from '@/types';
import { generateRemediationAction, updateRemediationStatusAction } from '@/app/reviews/actions';
import {
  Wand2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileCode,
  Loader2,
  HelpCircle,
} from 'lucide-react';

interface RemediationPanelProps {
  findingId: string;
  initialRemediations?: Remediation[];
}

export function RemediationPanel({ findingId, initialRemediations = [] }: RemediationPanelProps) {
  const [remediations, setRemediations] = useState<Remediation[]>(initialRemediations);
  const [isGenerating, setIsGenerating] = useState(false);
  const [reviewerComment, setReviewerComment] = useState('');
  const [activeRemediationId, setActiveRemediationId] = useState<string | null>(
    initialRemediations.length > 0 ? initialRemediations[0].id : null
  );
  const [isPending, startTransition] = useTransition();

  const activeRemediation = remediations.find((r) => r.id === activeRemediationId) || remediations[0] || null;

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const res = await generateRemediationAction(findingId);
      if (res.data) {
        const newRem = res.data as Remediation;
        setRemediations((prev) => [newRem, ...prev]);
        setActiveRemediationId(newRem.id);
      }
    } catch {
      // Ignore error
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStatusUpdate = (newStatus: RemediationStatus) => {
    if (!activeRemediation) return;

    startTransition(async () => {
      const res = await updateRemediationStatusAction(
        activeRemediation.id,
        newStatus,
        reviewerComment
      );
      if (res.data) {
        const updated = res.data as Remediation;
        setRemediations((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        setReviewerComment('');
      }
    });
  };

  const getStatusBadge = (status: RemediationStatus) => {
    switch (status) {
      case 'ACCEPTED':
        return (
          <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-[11px] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> ACCEPTED
          </span>
        );
      case 'REJECTED':
        return (
          <span className="bg-red-950 text-red-300 border border-red-800 text-[11px] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-red-400" /> REJECTED
          </span>
        );
      case 'NEEDS_REVISION':
        return (
          <span className="bg-amber-950 text-amber-300 border border-amber-800 text-[11px] px-2.5 py-0.5 rounded-full font-semibold flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> NEEDS REVISION
          </span>
        );
      case 'DRAFT':
      default:
        return (
          <span className="bg-slate-950 text-sky-400 border border-slate-800 text-[11px] px-2.5 py-0.5 rounded-full font-semibold flex items-center gap-1">
            <Wand2 className="w-3.5 h-3.5 text-sky-400" /> DRAFT PROPOSAL
          </span>
        );
    }
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 shadow-xl space-y-5 font-sans text-xs text-slate-100">
      {/* Header & Trigger */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-purple-400" />
          <h3 className="font-bold text-slate-200 text-sm">AI Remediation Proposal Assistant</h3>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={isGenerating}
          className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 shadow"
        >
          {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
          Generate Remediation Proposal
        </button>
      </div>

      {/* Main Remediation Workspace */}
      {activeRemediation ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
            <div className="flex items-center gap-2">
              <span className="bg-slate-950 text-purple-300 border border-slate-800 font-mono text-[11px] px-2 py-0.5 rounded font-bold">
                Type: {activeRemediation.remediationType}
              </span>
              {getStatusBadge(activeRemediation.status)}
            </div>

            <div className="text-[11px] font-mono text-slate-400">
              Model: {activeRemediation.modelName} | Confidence: {Math.round(activeRemediation.confidence * 100)}%
            </div>
          </div>

          {/* Issue Summary & Recommended Action */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-200">Recommended Action:</div>
            <p className="text-slate-300 leading-relaxed bg-slate-900/40 p-3 rounded-lg border border-slate-800">
              {activeRemediation.recommendedAction}
            </p>
          </div>

          {/* Suggested Language Box with Mandatory Legal Warning */}
          {activeRemediation.suggestedLanguage && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-slate-200 font-semibold">
                <span className="flex items-center gap-1.5">
                  <FileCode className="w-4 h-4 text-sky-400" /> Suggested Draft Language
                </span>
                <span className="text-[10px] text-amber-400 font-mono flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> Draft for Human / Legal Review
                </span>
              </div>

              <div className="bg-slate-900 border border-amber-900/50 p-4 rounded-xl font-mono text-slate-200 leading-relaxed whitespace-pre-wrap">
                {activeRemediation.suggestedLanguage}
              </div>

              <p className="text-[10px] text-slate-400 italic">
                * Note: Original contract text remains immutable. Suggested language is a draft position for authorized counsel review and does not guarantee statutory compliance.
              </p>
            </div>
          )}

          {/* Caveats */}
          {activeRemediation.caveats.length > 0 && (
            <div className="bg-slate-900/40 p-3 rounded-lg border border-slate-800 space-y-1">
              <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <HelpCircle className="w-3 h-3 text-slate-400" /> Operational Caveats:
              </div>
              <ul className="list-disc list-inside text-[11px] text-slate-400 space-y-0.5">
                {activeRemediation.caveats.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Reviewer Comment & Human Control Buttons */}
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3 pt-3">
            <div className="font-semibold text-slate-200">Human Reviewer Decision & Feedback:</div>

            <textarea
              value={reviewerComment}
              onChange={(e) => setReviewerComment(e.target.value)}
              placeholder="Add reviewer notes or feedback for this suggestion..."
              rows={2}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleStatusUpdate('ACCEPTED')}
                disabled={isPending}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold px-3.5 py-1.5 rounded-lg transition flex items-center gap-1"
              >
                {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                Accept Proposal
              </button>

              <button
                type="button"
                onClick={() => handleStatusUpdate('NEEDS_REVISION')}
                disabled={isPending}
                className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-semibold px-3.5 py-1.5 rounded-lg transition flex items-center gap-1"
              >
                <AlertTriangle className="w-3.5 h-3.5" /> Needs Revision
              </button>

              <button
                type="button"
                onClick={() => handleStatusUpdate('REJECTED')}
                disabled={isPending}
                className="bg-red-950 hover:bg-red-900 border border-red-800 text-red-300 font-semibold px-3.5 py-1.5 rounded-lg transition flex items-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject Proposal
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-slate-500 text-xs italic bg-slate-900/30 rounded-xl border border-slate-800/80">
          No remediation proposal generated yet. Click &quot;Generate Remediation Proposal&quot; above to create an evidence-grounded suggestion.
        </div>
      )}
    </div>
  );
}
