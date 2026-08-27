'use client';

import React, { useState, useEffect, useTransition, useCallback } from 'react';
import { Finding, RiskBand, CategoryRiskScore, RiskEngineCalculationResult } from '@/types';
import { executeRiskDetectionAction, getRiskFindingsAction } from '@/app/reviews/actions';
import { RiskDashboard } from './risk-dashboard';
import { RiskFindingCard } from './risk-finding-card';
import { ShieldAlert, Loader2, Play, Filter, AlertTriangle } from 'lucide-react';

interface RiskWorkspaceProps {
  reviewId: string;
  documentId: string;
  initialRiskScore?: number | null;
  initialRiskBand?: RiskBand | null;
  initialCategoryScores?: Record<string, CategoryRiskScore> | null;
  initialDominantTriggers?: string[] | null;
  initialScoringVersion?: string | null;
}

export function RiskWorkspace({
  reviewId,
  documentId,
  initialRiskScore,
  initialRiskBand,
  initialCategoryScores,
  initialDominantTriggers,
  initialScoringVersion,
}: RiskWorkspaceProps) {
  const [findings, setFindings] = useState<Finding[]>([]);
  const [riskScore, setRiskScore] = useState<number | null>(initialRiskScore ?? null);
  const [riskBand, setRiskBand] = useState<RiskBand | null>(initialRiskBand ?? null);
  const [categoryScores, setCategoryScores] = useState<Record<string, CategoryRiskScore> | null>(
    initialCategoryScores ?? null
  );
  const [dominantTriggers, setDominantTriggers] = useState<string[] | null>(initialDominantTriggers ?? null);
  const [scoringVersion, setScoringVersion] = useState<string>(initialScoringVersion || 'v1.0.0');

  const [isLoading, setIsLoading] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const loadFindings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getRiskFindingsAction(reviewId);
      if (res.data) {
        setFindings(res.data as Finding[]);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load risk findings');
    } finally {
      setIsLoading(false);
    }
  }, [reviewId]);

  useEffect(() => {
    loadFindings();
  }, [loadFindings]);

  const handleRunRiskEngine = () => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await executeRiskDetectionAction(reviewId, documentId);
        if (res.error) {
          setError(res.error);
        } else if (res.data) {
          const calc = res.data as RiskEngineCalculationResult;
          setRiskScore(calc.overallRiskScore);
          setRiskBand(calc.riskBand);
          setCategoryScores(calc.categoryScores);
          setDominantTriggers(calc.dominantRiskTriggers);
          setScoringVersion(calc.scoringVersion);
          await loadFindings();
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Risk engine execution failed');
      }
    });
  };

  const filteredFindings = findings.filter((f) => {
    if (filterSeverity !== 'ALL' && f.severity !== filterSeverity) return false;
    if (filterCategory !== 'ALL' && f.category.toLowerCase() !== filterCategory.toLowerCase()) return false;
    return true;
  });

  return (
    <div className="space-y-6 font-sans">
      {/* Top Action Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-red-950/80 border border-red-800/80 rounded-xl text-red-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Deterministic Risk Scoring Engine</h2>
            <p className="text-xs text-slate-400">
              Calculates bounded 0–100 risk score and category breakdowns from Phase 7 compliance assessments and Phase 5 clause intelligence using pure application logic.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunRiskEngine}
          disabled={isPending}
          className="bg-red-700 hover:bg-red-600 disabled:opacity-50 text-white font-medium text-sm px-5 py-2.5 rounded-lg transition shadow-md flex items-center gap-2"
        >
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
          {isPending ? 'Calculating Score...' : 'Calculate Risk Score'}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-950/50 border border-red-800 rounded-xl text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Risk Dashboard Overview */}
      <RiskDashboard
        overallRiskScore={riskScore}
        riskBand={riskBand}
        categoryScores={categoryScores}
        dominantRiskTriggers={dominantTriggers}
        scoringVersion={scoringVersion}
      />

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/60 p-3 rounded-lg border border-slate-800">
        <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
          <Filter className="w-4 h-4 text-slate-500" />
          <span>Risk Finding Filters:</span>
        </div>

        <div className="flex items-center gap-3 flex-wrap text-xs">
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Severities ({findings.length})</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
            <option value="INFORMATIONAL">INFORMATIONAL</option>
          </select>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Categories</option>
            <option value="data_protection font-capitalized">Data Protection</option>
            <option value="liability">Liability</option>
            <option value="indemnification">Indemnification</option>
            <option value="termination">Termination</option>
            <option value="confidentiality">Confidentiality</option>
          </select>
        </div>
      </div>

      {/* Risk Findings List */}
      {isLoading ? (
        <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-red-400" />
          <span>Loading risk findings...</span>
        </div>
      ) : filteredFindings.length === 0 ? (
        <div className="p-12 bg-slate-900/60 border border-slate-800 rounded-xl text-center text-slate-400 space-y-3">
          <AlertTriangle className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-base font-semibold text-slate-300">No Risk Findings Surfaced Yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click &quot;Calculate Risk Score&quot; above to run the deterministic risk engine over compliance and clause intelligence outputs.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredFindings.map((finding) => (
            <RiskFindingCard
              key={finding.id}
              finding={finding}
              onOverrideUpdated={loadFindings}
            />
          ))}
        </div>
      )}
    </div>
  );
}
