'use client';

import React, { useState } from 'react';
import { RiskExplainabilityGraph } from '@/lib/db/explainability';
import { ExplainabilitySummary } from './explainability-summary';
import {
  ShieldAlert,
  AlertTriangle,
  FileText,
  BookOpen,
  Calculator,
  History,
  CheckCircle2,
  ExternalLink,
  Bot,
  X,
} from 'lucide-react';

interface RiskEvidencePanelProps {
  graph: RiskExplainabilityGraph;
  onClose?: () => void;
}

export function RiskEvidencePanel({ graph, onClose }: RiskEvidencePanelProps) {
  const [activeTab, setActiveTab] = useState<'contract' | 'authority' | 'scoring' | 'provenance'>('contract');

  const {
    finding,
    scoring,
    contractEvidence,
    complianceAssessment,
    requirement,
    authorityEvidence,
    humanOverrideHistory,
    provenance,
  } = graph;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl space-y-6 font-sans max-w-4xl mx-auto text-slate-100">
      {/* Drawer / Modal Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-950/80 border border-red-800 rounded-lg text-red-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">Finding Traceability ID: {finding.id}</span>
              <span className="bg-slate-950 text-slate-300 border border-slate-800 text-[10px] px-2 py-0.5 rounded font-mono">
                {finding.severity}
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-100">{finding.findingStatement}</h2>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Executive Explainability Summary Component */}
      <ExplainabilitySummary graph={graph} />

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab('contract')}
          className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${
            activeTab === 'contract'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <FileText className="w-3.5 h-3.5" /> Contract Evidence
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('authority')}
          className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${
            activeTab === 'authority'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" /> Authority Source
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('scoring')}
          className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${
            activeTab === 'scoring'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Calculator className="w-3.5 h-3.5" /> Scoring Math
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('provenance')}
          className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${
            activeTab === 'provenance'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Bot className="w-3.5 h-3.5" /> AI Provenance
        </button>
      </div>

      {/* Tab 1: Contract Evidence */}
      {activeTab === 'contract' && (
        <div className="space-y-4 text-xs">
          {contractEvidence ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-slate-400 font-mono text-[11px] bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                <div>
                  Clause ID: <span className="text-slate-200 font-bold">{contractEvidence.stableClauseId}</span> | Page Range:{' '}
                  <span className="text-slate-200">{contractEvidence.pageStart}–{contractEvidence.pageEnd}</span>
                </div>
                {contractEvidence.isExcerptVerified && (
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified Source Text Match
                  </span>
                )}
              </div>

              {contractEvidence.headingTitle && (
                <div className="text-slate-300 font-semibold">
                  Section: {contractEvidence.sectionNumber || ''} {contractEvidence.headingTitle}
                </div>
              )}

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-slate-200 leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto">
                {contractEvidence.rawText}
              </div>
            </div>
          ) : (
            <div className="p-6 bg-slate-950 rounded-xl border border-slate-800 text-center text-slate-400 space-y-2">
              <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
              <p className="font-semibold text-slate-200">No Matching Contract Clause Evidence Found</p>
              <p className="text-[11px] text-slate-500">
                This risk represents a missing required provision. No contract text was found in the document matching requirement {requirement?.requirementCode || ''}.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Authority Source Evidence */}
      {activeTab === 'authority' && (
        <div className="space-y-4 text-xs">
          {complianceAssessment && (
            <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 space-y-1 text-slate-300">
              <div className="font-semibold text-slate-200">Compliance Assessment Rationale</div>
              <p className="leading-relaxed text-slate-400">{complianceAssessment.rationale}</p>
            </div>
          )}

          {authorityEvidence ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between bg-slate-950 p-3 rounded-lg border border-slate-800">
                <div>
                  <span className="font-bold text-slate-100">{authorityEvidence.sourceTitle}</span>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    Section: {authorityEvidence.sectionReference} | Authority: {authorityEvidence.authority}
                  </div>
                </div>

                {authorityEvidence.isTier3InternalPlaybook ? (
                  <span className="bg-amber-950 text-amber-300 border border-amber-800 text-[10px] px-2 py-1 rounded font-bold uppercase">
                    Internal Playbook — NOT LAW
                  </span>
                ) : (
                  <span className="bg-purple-950 text-purple-300 border border-purple-800 text-[10px] px-2 py-1 rounded font-bold uppercase">
                    Tier 1 Statutory Law
                  </span>
                )}
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono text-slate-200 leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto">
                {authorityEvidence.chunkText}
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2">
                <div>RRF Reranking Score: <span className="text-sky-400 font-bold">{authorityEvidence.rrfScore.toFixed(4)}</span></div>

                {authorityEvidence.canonicalUrl && (
                  <a
                    href={authorityEvidence.canonicalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-400 hover:text-sky-300 flex items-center gap-1 underline"
                  >
                    EUR-Lex Statutory Source <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 bg-slate-950 rounded-xl border border-slate-800 text-center text-slate-400">
              No authority RAG chunk cited.
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Scoring Math */}
      {activeTab === 'scoring' && (
        <div className="space-y-4 text-xs">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <h4 className="font-bold text-slate-200 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-400" />
              <span>Deterministic Risk Engine Scoring Breakdown</span>
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center font-mono">
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-400">Severity Weight</div>
                <div className="text-sm font-bold text-slate-200">{scoring.severityWeight} pts</div>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-400">Signal Modifier</div>
                <div className="text-sm font-bold text-sky-400">{scoring.signalModifier}x</div>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-400">Score Impact</div>
                <div className="text-sm font-bold text-amber-400">+{scoring.scoreContribution.toFixed(2)} pts</div>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-400">Overall Score</div>
                <div className="text-sm font-bold text-emerald-400">{scoring.overallRiskScore.toFixed(1)} / 100</div>
              </div>
            </div>

            {scoring.dominantRiskTriggerApplied && (
              <div className="p-3 bg-amber-950/40 border border-amber-800/80 rounded-lg text-amber-200 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{scoring.dominantRiskTriggerApplied}</span>
              </div>
            )}
          </div>

          {humanOverrideHistory.isOverridden && (
            <div className="bg-purple-950/40 border border-purple-900 p-4 rounded-xl text-purple-200 space-y-2">
              <div className="font-bold flex items-center gap-2 text-purple-300">
                <History className="w-4 h-4" />
                <span>Reviewer Override Audit Record</span>
              </div>
              <p className="text-xs">
                Original rating of <span className="font-mono font-bold">{humanOverrideHistory.originalSeverity}</span> (+{humanOverrideHistory.originalScoreContribution?.toFixed(2)} pts) was adjusted to <span className="font-mono font-bold">{finding.severity}</span>.
              </p>
              <p className="text-[11px] text-purple-300/80 italic">Reason: &quot;{humanOverrideHistory.reviewerReason}&quot;</p>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: AI Provenance */}
      {activeTab === 'provenance' && (
        <div className="space-y-4 text-xs font-mono">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-slate-300">
            <div>Provider: <span className="text-slate-100 font-bold">{provenance.modelProvider}</span></div>
            <div>Model: <span className="text-sky-400 font-bold">{provenance.modelName}</span></div>
            <div>Prompt Version: <span className="text-purple-400">{provenance.promptVersion}</span></div>
            <div>Analysis Run ID: <span className="text-slate-400">{provenance.analysisRunId || 'run-mock-001'}</span></div>
            <div>Confidence Rating: <span className="text-emerald-400">{Math.round(provenance.confidence * 100)}%</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
