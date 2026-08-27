'use client';

import React, { useState, useTransition } from 'react';
import { ComplianceAssessment, HumanAssessmentStatus } from '@/types';
import { updateComplianceAssessmentStatusAction } from '@/app/reviews/actions';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Shield,
  FileText,
  BookOpen,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Loader2,
  Tag,
} from 'lucide-react';

interface ComplianceAssessmentCardProps {
  assessment: ComplianceAssessment;
  onStatusUpdated?: () => void;
}

export function ComplianceAssessmentCard({ assessment, onStatusUpdated }: ComplianceAssessmentCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [humanStatus, setHumanStatus] = useState<HumanAssessmentStatus>(assessment.humanStatus);
  const [comment, setComment] = useState(assessment.reviewerComment || '');
  const [showCommentInput, setShowCommentInput] = useState(false);
  const [isPending, startTransition] = useTransition();

  const req = assessment.requirement;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SATISFIED':
        return (
          <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-xs px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> SATISFIED
          </span>
        );
      case 'PARTIALLY_SATISFIED':
        return (
          <span className="bg-amber-950 text-amber-300 border border-amber-800 text-xs px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> PARTIALLY SATISFIED
          </span>
        );
      case 'NOT_SATISFIED':
        return (
          <span className="bg-red-950 text-red-300 border border-red-800 text-xs px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5" /> NOT SATISFIED
          </span>
        );
      case 'NOT_APPLICABLE':
        return (
          <span className="bg-slate-800 text-slate-400 border border-slate-700 text-xs px-2.5 py-1 rounded-md font-medium">
            NOT APPLICABLE
          </span>
        );
      case 'INSUFFICIENT_EVIDENCE':
      default:
        return (
          <span className="bg-slate-900 text-slate-300 border border-slate-700 text-xs px-2.5 py-1 rounded-md font-medium flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" /> INSUFFICIENT EVIDENCE
          </span>
        );
    }
  };

  const getCoverageBadge = (coverage: string) => {
    switch (coverage) {
      case 'FULL':
        return <span className="text-[10px] font-mono bg-emerald-900/40 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded">Evidence: FULL</span>;
      case 'PARTIAL':
        return <span className="text-[10px] font-mono bg-amber-900/40 text-amber-300 border border-amber-800 px-2 py-0.5 rounded">Evidence: PARTIAL</span>;
      case 'CONFLICTING':
        return <span className="text-[10px] font-mono bg-purple-900/40 text-purple-300 border border-purple-800 px-2 py-0.5 rounded">Evidence: CONFLICTING</span>;
      case 'NONE':
      default:
        return <span className="text-[10px] font-mono bg-slate-800 text-slate-400 border border-slate-700 px-2 py-0.5 rounded">Evidence: NONE</span>;
    }
  };

  const getTierBadge = (tier?: string) => {
    if (tier === 'TIER_1') {
      return <span className="bg-purple-950 text-purple-300 border border-purple-800 text-[10px] px-2 py-0.5 rounded font-medium">Tier 1 — Primary Legal</span>;
    }
    return <span className="bg-amber-950 text-amber-300 border border-amber-800 text-[10px] px-2 py-0.5 rounded font-medium">Tier 3 — Internal Playbook</span>;
  };

  const handleUpdateStatus = (newStatus: 'CONFIRMED' | 'DISMISSED' | 'FLAGGED') => {
    startTransition(async () => {
      const res = await updateComplianceAssessmentStatusAction(assessment.id, newStatus, comment);
      if (res.data) {
        setHumanStatus(newStatus);
        setShowCommentInput(false);
        if (onStatusUpdated) onStatusUpdated();
      }
    });
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col gap-4 font-sans">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span className="font-mono text-xs font-semibold text-sky-400">{req?.requirementCode || assessment.requirementId}</span>
            {getTierBadge(req?.authorityTier)}
            {getCoverageBadge(assessment.evidenceCoverage)}
          </div>
          <h3 className="text-base font-semibold text-slate-100">
            {req?.title || 'Requirement Assessment'}
          </h3>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Section: {req?.sectionReference || 'N/A'} | Jurisdiction: {req?.jurisdiction || 'EU-GDPR'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {getStatusBadge(assessment.status)}
          <div className="text-right font-mono text-xs text-slate-400">
            <div>AI Confidence</div>
            <div className="font-semibold text-slate-200">{Math.round(assessment.confidence * 100)}%</div>
          </div>
        </div>
      </div>

      {/* Rationale Excerpt */}
      <div className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3.5 rounded-lg border border-slate-800/80">
        <strong className="text-slate-200 font-medium block mb-1">Requirement Coverage Assessment Rationale:</strong>
        {assessment.rationale}
      </div>

      {/* Missing Elements / Uncertainties if any */}
      {(assessment.missingElements.length > 0 || assessment.uncertainties.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {assessment.missingElements.length > 0 && (
            <div className="p-3 bg-amber-950/30 border border-amber-900/50 rounded-lg text-amber-200/90">
              <strong className="block font-medium mb-1 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Missing Required Elements:
              </strong>
              <ul className="list-disc list-inside space-y-0.5">
                {assessment.missingElements.map((el, i) => (
                  <li key={i}>{el}</li>
                ))}
              </ul>
            </div>
          )}

          {assessment.uncertainties.length > 0 && (
            <div className="p-3 bg-purple-950/30 border border-purple-900/50 rounded-lg text-purple-200/90">
              <strong className="block font-medium mb-1 flex items-center gap-1">
                <HelpCircle className="w-3.5 h-3.5" /> Uncertainty & Contradictions:
              </strong>
              <ul className="list-disc list-inside space-y-0.5">
                {assessment.uncertainties.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Expand/Collapse Evidence Details Toggle */}
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 font-medium transition self-start pt-1"
      >
        {isExpanded ? (
          <>
            <ChevronUp className="w-4 h-4" /> Hide Evidence Traceability Details
          </>
        ) : (
          <>
            <ChevronDown className="w-4 h-4" /> View Evidence Traceability ({assessment.contractEvidence.length} Contract Clauses, {assessment.authorityEvidence.length} RAG Authority Chunks)
          </>
        )}
      </button>

      {/* Collapsible Evidence Section */}
      {isExpanded && (
        <div className="space-y-4 pt-2 border-t border-slate-800/80">
          {/* Contract Evidence */}
          <div>
            <h4 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-sky-400" /> Cited Contract Clause Evidence ({assessment.contractEvidence.length})
            </h4>

            {assessment.contractEvidence.length === 0 ? (
              <p className="text-xs text-slate-400 italic bg-slate-950 p-3 rounded border border-slate-800">
                No matching contract clause evidence found in document text.
              </p>
            ) : (
              <div className="space-y-2">
                {assessment.contractEvidence.map((ev, i) => (
                  <div key={i} className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs font-mono">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                      <span className="text-sky-300 font-semibold">{ev.stableClauseId}</span>
                      <span>Pages {ev.pageStart} - {ev.pageEnd}</span>
                    </div>
                    <p className="text-slate-300 text-xs font-sans leading-relaxed">{ev.excerpt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RAG Authority Evidence */}
          <div>
            <h4 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-purple-400" /> Cited Knowledge Base RAG Evidence ({assessment.authorityEvidence.length})
            </h4>

            {assessment.authorityEvidence.length === 0 ? (
              <p className="text-xs text-slate-400 italic bg-slate-950 p-3 rounded border border-slate-800">
                No authority chunks retrieved.
              </p>
            ) : (
              <div className="space-y-2">
                {assessment.authorityEvidence.map((a, i) => (
                  <div key={i} className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-xs font-mono">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                      <div className="flex items-center gap-2">
                        {getTierBadge(a.authorityTier)}
                        <span className="text-slate-200 font-semibold">{a.sectionReference}</span>
                      </div>
                      <span className="bg-slate-900 text-sky-400 border border-slate-700 px-2 py-0.5 rounded font-bold">
                        RRF Score: {a.rrfScore.toFixed(4)}
                      </span>
                    </div>
                    <p className="text-slate-300 text-xs font-sans leading-relaxed">{a.excerpt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Human Review Controls Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80 text-xs">
        <div className="flex items-center gap-2 text-slate-400">
          <Shield className="w-3.5 h-3.5 text-slate-500" />
          <span>Reviewer Status:</span>
          <span className="font-semibold text-slate-200">{humanStatus}</span>
        </div>

        <div className="flex items-center gap-2">
          {showCommentInput ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Enter reviewer comment..."
                className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => handleUpdateStatus('CONFIRMED')}
                disabled={isPending}
                className="bg-emerald-700 hover:bg-emerald-600 text-white px-2.5 py-1 rounded transition flex items-center gap-1 font-medium"
              >
                {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Confirm'}
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleUpdateStatus('CONFIRMED')}
                disabled={isPending || humanStatus === 'CONFIRMED'}
                className="bg-emerald-950 hover:bg-emerald-900 disabled:opacity-50 text-emerald-300 border border-emerald-800 px-3 py-1 rounded transition font-medium"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStatus('DISMISSED')}
                disabled={isPending || humanStatus === 'DISMISSED'}
                className="bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 border border-slate-700 px-3 py-1 rounded transition font-medium"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStatus('FLAGGED')}
                disabled={isPending || humanStatus === 'FLAGGED'}
                className="bg-purple-950 hover:bg-purple-900 disabled:opacity-50 text-purple-300 border border-purple-800 px-3 py-1 rounded transition font-medium flex items-center gap-1"
              >
                <Tag className="w-3 h-3" /> Flag
              </button>
              <button
                type="button"
                onClick={() => setShowCommentInput(true)}
                className="text-slate-400 hover:text-slate-200 p-1 transition"
                title="Add Comment"
              >
                <MessageSquare className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
