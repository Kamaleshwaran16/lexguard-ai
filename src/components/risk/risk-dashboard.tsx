'use client';

import React from 'react';
import { RiskBand, CategoryRiskScore } from '@/types';
import { ShieldAlert, AlertTriangle, TrendingUp } from 'lucide-react';

interface RiskDashboardProps {
  overallRiskScore: number | null;
  riskBand: RiskBand | null;
  categoryScores?: Record<string, CategoryRiskScore> | null;
  dominantRiskTriggers?: string[] | null;
  scoringVersion?: string | null;
}

export function RiskDashboard({
  overallRiskScore,
  riskBand,
  categoryScores,
  dominantRiskTriggers,
  scoringVersion = 'v1.0.0',
}: RiskDashboardProps) {
  const score = overallRiskScore ?? 0.0;
  const band = riskBand || 'LOW';

  const getBandBadge = (b: RiskBand) => {
    switch (b) {
      case 'CRITICAL':
        return <span className="bg-red-950 text-red-300 border border-red-800 text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider">CRITICAL RISK</span>;
      case 'HIGH':
        return <span className="bg-amber-950 text-amber-300 border border-amber-800 text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider">HIGH RISK</span>;
      case 'ELEVATED':
        return <span className="bg-purple-950 text-purple-300 border border-purple-800 text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider">ELEVATED RISK</span>;
      case 'MODERATE':
        return <span className="bg-sky-950 text-sky-300 border border-sky-800 text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider">MODERATE RISK</span>;
      case 'LOW':
      default:
        return <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-xs px-3 py-1 rounded-full font-bold uppercase tracking-wider">LOW RISK</span>;
    }
  };

  const getScoreColor = (s: number) => {
    if (s > 80) return 'text-red-400';
    if (s > 60) return 'text-amber-400';
    if (s > 40) return 'text-purple-400';
    if (s > 20) return 'text-sky-400';
    return 'text-emerald-400';
  };

  const categories = categoryScores ? Object.values(categoryScores) : [];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6 font-sans">
      {/* Top Header & Score Summary */}
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl">
            <ShieldAlert className={`w-8 h-8 ${getScoreColor(score)}`} />
          </div>
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <h2 className="text-lg font-bold text-slate-100">Deterministic Contract Risk Profile</h2>
              {getBandBadge(band)}
            </div>
            <p className="text-xs text-slate-400 font-mono">
              Engine Version: {scoringVersion} | Algorithm: Bounded Weighted Category Aggregation + Dominant Safeguards
            </p>
          </div>
        </div>

        {/* Overall Score Dial */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center gap-4 text-right">
          <div>
            <div className="text-[11px] text-slate-400 uppercase tracking-wider font-mono font-medium">Overall Score</div>
            <div className={`text-3xl font-extrabold font-mono ${getScoreColor(score)}`}>
              {score.toFixed(1)} <span className="text-sm font-normal text-slate-500">/ 100</span>
            </div>
          </div>
        </div>
      </div>

      {/* Dominant Risk Triggers Alert Box */}
      {dominantRiskTriggers && dominantRiskTriggers.length > 0 && (
        <div className="p-4 bg-amber-950/40 border border-amber-800/80 rounded-xl text-xs text-amber-200/90 space-y-1.5">
          <div className="font-semibold text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Dominant Risk Floor Applied:</span>
          </div>
          <ul className="list-disc list-inside space-y-1 font-mono text-[11px]">
            {dominantRiskTriggers.map((trig, i) => (
              <li key={i}>{trig}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Category Scores Grid */}
      {categories.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
            <span>Category Score Breakdown</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {categories.map((c) => (
              <div key={c.category} className="bg-slate-950 p-3.5 rounded-lg border border-slate-800 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 capitalize">{c.category.replace('_', ' ')}</span>
                  <span className="text-[10px] font-mono text-slate-400">Weight: {c.weight}x</span>
                </div>

                <div className="flex items-end justify-between">
                  <span className={`text-xl font-bold font-mono ${getScoreColor(c.normalizedScore)}`}>
                    {c.normalizedScore.toFixed(1)}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {c.findingsCount} findings
                  </span>
                </div>

                {/* Mini Bar */}
                <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      c.normalizedScore > 70 ? 'bg-red-500' : c.normalizedScore > 40 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, c.normalizedScore)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
