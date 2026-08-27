'use client';

import React, { useState, useEffect, useTransition, useCallback } from 'react';
import { ComplianceAssessment } from '@/types';
import { analyzeReviewComplianceAction, getComplianceAssessmentsAction } from '@/app/reviews/actions';
import { ComplianceAssessmentCard } from './compliance-assessment-card';
import { ShieldCheck, Loader2, Play, Filter, CheckCircle2, AlertTriangle, XCircle, HelpCircle } from 'lucide-react';

interface ComplianceWorkspaceProps {
  reviewId: string;
  documentId: string;
}

export function ComplianceWorkspace({ reviewId, documentId }: ComplianceWorkspaceProps) {
  const [assessments, setAssessments] = useState<ComplianceAssessment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterTier, setFilterTier] = useState<string>('ALL');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const loadAssessments = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getComplianceAssessmentsAction(reviewId);
      if (res.data) {
        setAssessments(res.data as ComplianceAssessment[]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load compliance assessments';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [reviewId]);

  useEffect(() => {
    loadAssessments();
  }, [loadAssessments]);

  const handleRunAnalysis = () => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await analyzeReviewComplianceAction(reviewId, documentId);
        if (res.error) {
          setError(res.error);
        } else {
          await loadAssessments();
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Analysis failed';
        setError(msg);
      }
    });
  };

  const filteredAssessments = assessments.filter((a) => {
    if (filterStatus !== 'ALL' && a.status !== filterStatus) return false;
    if (filterTier !== 'ALL' && a.requirement?.authorityTier !== filterTier) return false;
    return true;
  });

  const satisfiedCount = assessments.filter((a) => a.status === 'SATISFIED').length;
  const partialCount = assessments.filter((a) => a.status === 'PARTIALLY_SATISFIED').length;
  const notSatisfiedCount = assessments.filter((a) => a.status === 'NOT_SATISFIED').length;
  const insufficientCount = assessments.filter((a) => a.status === 'INSUFFICIENT_EVIDENCE').length;

  return (
    <div className="space-y-6 font-sans">
      {/* Action Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-sky-950/80 border border-sky-800/80 rounded-xl text-sky-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Requirement Coverage Assessment Engine</h2>
            <p className="text-xs text-slate-400">
              Evaluates extracted contract clauses against configured statutory regulations (Tier 1) and procurement risk playbooks (Tier 3) using Hybrid RAG retrieval.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunAnalysis}
          disabled={isPending}
          className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-medium text-sm px-5 py-2.5 rounded-lg transition shadow-md flex items-center gap-2"
        >
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
          {isPending ? 'Analyzing Requirements...' : 'Run Compliance Analysis'}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-950/50 border border-red-800 rounded-xl text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Summary Counters Bar */}
      {assessments.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
            <div className="p-2 bg-emerald-950 border border-emerald-800 rounded-lg text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400 font-mono">Satisfied</div>
              <div className="text-lg font-bold text-slate-100">{satisfiedCount}</div>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
            <div className="p-2 bg-amber-950 border border-amber-800 rounded-lg text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400 font-mono">Partially Satisfied</div>
              <div className="text-lg font-bold text-slate-100">{partialCount}</div>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
            <div className="p-2 bg-red-950 border border-red-800 rounded-lg text-red-400">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400 font-mono">Not Satisfied</div>
              <div className="text-lg font-bold text-slate-100">{notSatisfiedCount}</div>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center gap-3">
            <div className="p-2 bg-slate-950 border border-slate-700 rounded-lg text-slate-400">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-400 font-mono">Insufficient Evidence</div>
              <div className="text-lg font-bold text-slate-100">{insufficientCount}</div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/60 p-3 rounded-lg border border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
          <Filter className="w-4 h-4 text-slate-500" />
          <span>Filters:</span>
        </div>

        <div className="flex items-center gap-3 flex-wrap text-xs">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Statuses ({assessments.length})</option>
            <option value="SATISFIED">Satisfied</option>
            <option value="PARTIALLY_SATISFIED">Partially Satisfied</option>
            <option value="NOT_SATISFIED">Not Satisfied</option>
            <option value="INSUFFICIENT_EVIDENCE">Insufficient Evidence</option>
            <option value="NOT_APPLICABLE">Not Applicable</option>
          </select>

          <select
            value={filterTier}
            onChange={(e) => setFilterTier(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Authority Tiers</option>
            <option value="TIER_1">Tier 1 — Primary Legal Statutes</option>
            <option value="TIER_3">Tier 3 — Internal Playbooks</option>
          </select>
        </div>
      </div>

      {/* Assessment List */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
          <span>Loading compliance assessments...</span>
        </div>
      ) : filteredAssessments.length === 0 ? (
        <div className="p-12 bg-slate-900/60 border border-slate-800 rounded-xl text-center text-slate-400 space-y-3">
          <ShieldCheck className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-base font-semibold text-slate-300">No Compliance Assessments Found</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click &quot;Run Compliance Analysis&quot; above to evaluate this document against configured statutory and playbook requirements.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAssessments.map((assessment) => (
            <ComplianceAssessmentCard
              key={assessment.id}
              assessment={assessment}
              onStatusUpdated={loadAssessments}
            />
          ))}
        </div>
      )}
    </div>
  );
}
