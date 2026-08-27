'use client';

import React from 'react';
import { RiskExplainabilityGraph } from '@/lib/db/explainability';
import { ShieldCheck, AlertTriangle, FileText, BookOpen, Calculator, HelpCircle } from 'lucide-react';

interface ExplainabilitySummaryProps {
  graph: RiskExplainabilityGraph;
}

export function ExplainabilitySummary({ graph }: ExplainabilitySummaryProps) {
  const { finding, scoring, contractEvidence, requirement, authorityEvidence, complianceAssessment } = graph;

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4 font-sans text-xs">
      <div className="flex items-center gap-2 text-slate-200 font-bold border-b border-slate-800 pb-3">
        <ShieldCheck className="w-4 h-4 text-sky-400" />
        <span>Legal Decision Explainability Summary</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-300">
        {/* Q1: What did LexGuard find? */}
        <div className="space-y-1 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div className="font-semibold text-slate-200 flex items-center gap-1.5 text-xs">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            <span>1. What did LexGuard find?</span>
          </div>
          <p className="text-slate-300 leading-relaxed font-medium">{finding.findingStatement}</p>
        </div>

        {/* Q2: Why? */}
        <div className="space-y-1 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div className="font-semibold text-slate-200 flex items-center gap-1.5 text-xs">
            <FileText className="w-3.5 h-3.5 text-sky-400" />
            <span>2. Why was this identified?</span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            {contractEvidence
              ? `Contract Clause ${contractEvidence.stableClauseId} (Page ${contractEvidence.pageStart}) addresses requirement ${requirement?.requirementCode || 'Scope'}.`
              : `Missing required provision: No contract text found satisfying ${requirement?.requirementCode || 'requirement'}.`}
          </p>
        </div>

        {/* Q3: What source supports the assessment? */}
        <div className="space-y-1 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div className="font-semibold text-slate-200 flex items-center gap-1.5 text-xs">
            <BookOpen className="w-3.5 h-3.5 text-purple-400" />
            <span>3. Supporting Authority Source?</span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            {authorityEvidence
              ? `${authorityEvidence.sourceTitle} (${authorityEvidence.sectionReference}). ${authorityEvidence.isTier3InternalPlaybook ? 'Internal Playbook Policy.' : 'Tier 1 Statutory Law.'}`
              : 'Standard legal baseline specification.'}
          </p>
        </div>

        {/* Q4: How was the score calculated? */}
        <div className="space-y-1 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
          <div className="font-semibold text-slate-200 flex items-center gap-1.5 text-xs">
            <Calculator className="w-3.5 h-3.5 text-emerald-400" />
            <span>4. Score Calculation Rule?</span>
          </div>
          <p className="text-slate-300 leading-relaxed font-mono">
            {scoring.severityWeight} base pts × {scoring.signalModifier}x signal modifier = +{scoring.scoreContribution.toFixed(2)} pts. Engine Rule: {scoring.scoringVersion}.
          </p>
        </div>

        {/* Q5: What is uncertain? */}
        <div className="space-y-1 bg-slate-900/60 p-3 rounded-lg border border-slate-800 md:col-span-2">
          <div className="font-semibold text-slate-200 flex items-center gap-1.5 text-xs">
            <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
            <span>5. Evidence Coverage & AI Confidence</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-slate-300">
            <div>
              Evidence Coverage: <span className="font-mono text-sky-300 font-semibold">{complianceAssessment?.evidenceCoverage || 'FULL'}</span>
            </div>
            <div>
              AI Confidence: <span className="font-mono text-purple-300 font-semibold">{Math.round((complianceAssessment?.confidence || 0.9) * 100)}%</span>
            </div>
            {complianceAssessment?.missingElements && complianceAssessment.missingElements.length > 0 && (
              <div>
                Missing Elements: <span className="font-mono text-amber-300">{complianceAssessment.missingElements.join(', ')}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
