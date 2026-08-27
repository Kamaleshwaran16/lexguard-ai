'use client';

import React, { useState, useTransition } from 'react';
import { Finding, FindingSeverity } from '@/types';
import { overrideRiskSeverityAction, getRiskExplainabilityAction } from '@/app/reviews/actions';
import { RiskExplainabilityGraph } from '@/lib/db/explainability';
import { RiskEvidencePanel } from '@/components/explainability/risk-evidence-panel';
import { RemediationPanel } from '@/components/remediation/remediation-panel';
import {
  AlertCircle,
  AlertTriangle,
  ShieldAlert,
  Info,
  CheckCircle2,
  Edit3,
  Loader2,
  History,
  ShieldCheck,
  Wand2,
} from 'lucide-react';

interface RiskFindingCardProps {
  finding: Finding;
  onOverrideUpdated?: () => void;
}

export function RiskFindingCard({ finding, onOverrideUpdated }: RiskFindingCardProps) {
  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const [selectedSeverity, setSelectedSeverity] = useState<FindingSeverity>(finding.severity);
  const [overrideReason, setOverrideReason] = useState('');
  const [explainabilityGraph, setExplainabilityGraph] = useState<RiskExplainabilityGraph | null>(null);
  const [showExplainabilityModal, setShowExplainabilityModal] = useState(false);
  const [showRemediationSection, setShowRemediationSection] = useState(false);
  const [isLoadingExplainability, setIsLoadingExplainability] = useState(false);

  const [isPending, startTransition] = useTransition();

  const getSeverityBadge = (sev: FindingSeverity) => {
    switch (sev) {
      case 'CRITICAL':
        return (
          <span className="bg-red-950 text-red-300 border border-red-800 text-xs px-2.5 py-1 rounded font-bold flex items-center gap-1">
            <ShieldAlert className="w-3.5 h-3.5 text-red-400" /> CRITICAL
          </span>
        );
      case 'HIGH':
        return (
          <span className="bg-amber-950 text-amber-300 border border-amber-800 text-xs px-2.5 py-1 rounded font-bold flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> HIGH
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="bg-purple-950 text-purple-300 border border-purple-800 text-xs px-2.5 py-1 rounded font-semibold flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-purple-400" /> MEDIUM
          </span>
        );
      case 'LOW':
        return (
          <span className="bg-sky-950 text-sky-300 border border-sky-800 text-xs px-2.5 py-1 rounded font-medium">
            LOW
          </span>
        );
      case 'INFORMATIONAL':
      default:
        return (
          <span className="bg-slate-900 text-slate-400 border border-slate-700 text-xs px-2.5 py-1 rounded font-medium flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-slate-400" /> INFORMATIONAL
          </span>
        );
    }
  };

  const handleInspectExplainability = async () => {
    setIsLoadingExplainability(true);
    try {
      const res = await getRiskExplainabilityAction(finding.id);
      if (res.data) {
        setExplainabilityGraph(res.data as RiskExplainabilityGraph);
        setShowExplainabilityModal(true);
      }
    } catch {
      // Ignore
    } finally {
      setIsLoadingExplainability(false);
    }
  };

  const handleOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideReason.trim()) return;

    startTransition(async () => {
      const res = await overrideRiskSeverityAction(finding.id, selectedSeverity, overrideReason);
      if (res.data) {
        setShowOverrideForm(false);
        if (onOverrideUpdated) onOverrideUpdated();
      }
    });
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col gap-4 font-sans">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            {getSeverityBadge(finding.severity)}
            <span className="bg-slate-950 text-sky-400 border border-slate-800 font-mono text-[11px] px-2 py-0.5 rounded font-semibold">
              Signal: {finding.signalType || 'COMPLIANCE_GAP'}
            </span>
            <span className="bg-slate-950 text-slate-300 border border-slate-800 text-[11px] px-2 py-0.5 rounded capitalize">
              Category: {finding.category}
            </span>
            {finding.isVerified ? (
              <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-[10px] px-2 py-0.5 rounded flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Evidence Verified
              </span>
            ) : (
              <span className="bg-slate-950 text-slate-500 border border-slate-800 text-[10px] px-2 py-0.5 rounded">
                Unverified (0 pts)
              </span>
            )}
          </div>
          <h3 className="text-sm font-bold text-slate-100 mt-1">{finding.findingStatement}</h3>
        </div>

        <div className="text-right font-mono">
          <div className="text-[11px] text-slate-400">Score Impact</div>
          <div className="text-base font-extrabold text-amber-400">
            +{finding.scoreContribution?.toFixed(2) || '0.00'} pts
          </div>
        </div>
      </div>

      {/* Rationale & Recommendation */}
      <div className="space-y-3 text-xs">
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/80 text-slate-300 leading-relaxed">
          <strong className="text-slate-200 font-medium block mb-1">Rationale:</strong>
          {finding.rationale}
        </div>

        {finding.recommendation && (
          <div className="bg-sky-950/30 p-3 rounded-lg border border-sky-900/50 text-sky-200 leading-relaxed">
            <strong className="text-sky-300 font-medium block mb-1">Recommendation:</strong>
            {finding.recommendation}
          </div>
        )}
      </div>

      {/* Historical Override Audit Banner if overridden */}
      {finding.originalSeverity && (
        <div className="p-3 bg-purple-950/40 border border-purple-900/60 rounded-lg text-xs text-purple-200/90 flex items-start gap-2">
          <History className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-purple-300">Reviewer Override Preserved:</span> Originally rated{' '}
            <span className="font-mono font-bold text-purple-200">{finding.originalSeverity}</span>. Reason: &quot;
            {finding.overrideReason}&quot;.
          </div>
        </div>
      )}

      {/* Footer Controls: Inspect Evidence, Remediation & Human Override */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleInspectExplainability}
            disabled={isLoadingExplainability}
            className="bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-800 px-3 py-1.5 rounded transition flex items-center gap-1.5 font-medium"
          >
            {isLoadingExplainability ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
            )}
            Inspect Traceability Graph
          </button>

          <button
            type="button"
            onClick={() => setShowRemediationSection(!showRemediationSection)}
            className="bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-800 px-3 py-1.5 rounded transition flex items-center gap-1.5 font-medium"
          >
            <Wand2 className="w-3.5 h-3.5 text-purple-400" />
            {showRemediationSection ? 'Hide AI Remediation' : 'AI Remediation Assistant'}
          </button>
        </div>

        <div>
          {showOverrideForm ? (
            <form onSubmit={handleOverrideSubmit} className="flex flex-wrap items-center gap-2">
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value as FindingSeverity)}
                className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
                <option value="INFORMATIONAL">INFORMATIONAL</option>
              </select>

              <input
                type="text"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Reason for override..."
                required
                className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none"
              />

              <button
                type="submit"
                disabled={isPending || !overrideReason.trim()}
                className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-medium px-3 py-1 rounded transition flex items-center gap-1"
              >
                {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Save'}
              </button>

              <button
                type="button"
                onClick={() => setShowOverrideForm(false)}
                className="text-slate-400 hover:text-slate-200 px-2 py-1"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowOverrideForm(true)}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-3 py-1 rounded transition flex items-center gap-1.5 font-medium"
            >
              <Edit3 className="w-3.5 h-3.5" /> Override Severity
            </button>
          )}
        </div>
      </div>

      {/* Remediation Workspace Section */}
      {showRemediationSection && (
        <div className="pt-2 border-t border-slate-800">
          <RemediationPanel findingId={finding.id} />
        </div>
      )}

      {/* Explainability Modal Panel */}
      {showExplainabilityModal && explainabilityGraph && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <RiskEvidencePanel
            graph={explainabilityGraph}
            onClose={() => setShowExplainabilityModal(false)}
          />
        </div>
      )}
    </div>
  );
}
