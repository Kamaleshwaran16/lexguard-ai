'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { processDocumentAction, analyzeDocumentClausesAction, getAnalysisRunStatusAction } from '@/app/reviews/actions';
import { Play, Loader2, AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';

export interface DocumentAnalysisTriggerProps {
  documentId: string;
  reviewId: string;
  isExtracted: boolean;
}

export function DocumentAnalysisTrigger({
  documentId,
  reviewId,
  isExtracted,
}: DocumentAnalysisTriggerProps) {
  const [isProcessingStructure, setIsProcessingStructure] = React.useState(false);
  const [isProcessingAi, setIsProcessingAi] = React.useState(false);
  const [activeRunId, setActiveRunId] = React.useState<string | null>(null);
  const [aiProgress, setAiProgress] = React.useState<{ completed: number; total: number } | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  // Structure Analysis Trigger
  const handleProcessStructure = async () => {
    try {
      setIsProcessingStructure(true);
      setErrorMsg(null);
      setSuccessMsg(null);

      const res = await processDocumentAction(documentId, reviewId);

      if (res.error) {
        throw new Error(res.error);
      }

      setSuccessMsg('Document structure analyzed and saved successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Structure processing failed.';
      setErrorMsg(msg);
    } finally {
      setIsProcessingStructure(false);
    }
  };

  // AI Clause Classification Trigger
  const handleProcessAi = async () => {
    try {
      setIsProcessingAi(true);
      setErrorMsg(null);
      setSuccessMsg(null);
      setAiProgress(null);

      const res = await analyzeDocumentClausesAction(documentId, reviewId);

      if (res.error) {
        throw new Error(res.error);
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pipelineData = res.data as any;

      if (pipelineData?.analysisRunId) {
        setActiveRunId(pipelineData.analysisRunId);
        setAiProgress({
          completed: pipelineData.completedClauses,
          total: pipelineData.totalClauses,
        });
      }

      setSuccessMsg(`Clause AI classification completed (${pipelineData?.completedClauses || 0} clauses analyzed).`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI Clause classification failed.';
      setErrorMsg(msg);
    } finally {
      setIsProcessingAi(false);
    }
  };

  // Poll database status if active run exists
  React.useEffect(() => {
    if (!activeRunId || !isProcessingAi) return;

    const interval = setInterval(async () => {
      const res = await getAnalysisRunStatusAction(activeRunId);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const statusData = res.data as any;
      if (statusData) {
        setAiProgress({
          completed: statusData.clausesCompleted,
          total: statusData.clausesAttempted,
        });

        if (statusData.status !== 'RUNNING') {
          clearInterval(interval);
          setIsProcessingAi(false);
          setActiveRunId(null);
        }
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [activeRunId, isProcessingAi]);

  return (
    <div className="space-y-3">
      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        {/* Phase 4 Structure Trigger */}
        <Button
          variant={isExtracted ? 'outline' : 'primary'}
          size="sm"
          onClick={handleProcessStructure}
          disabled={isProcessingStructure || isProcessingAi}
        >
          {isProcessingStructure ? (
            <>
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin text-blue-400" />
              <span>Analyzing Document Structure...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-1.5 text-emerald-400 fill-emerald-400" />
              <span>{isExtracted ? 'Re-analyze Structure' : 'Analyze Structure'}</span>
            </>
          )}
        </Button>

        {/* Phase 5 AI Clause Classification Trigger */}
        {isExtracted && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleProcessAi}
            disabled={isProcessingStructure || isProcessingAi}
            className="bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border-purple-500/30"
          >
            {isProcessingAi ? (
              <>
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin text-purple-400" />
                <span>
                  {aiProgress
                    ? `${aiProgress.completed} / ${aiProgress.total} clauses analyzed`
                    : 'Analyzing Clauses...'}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-1.5 text-purple-400" />
                <span>Run Clause AI Classification</span>
              </>
            )}
          </Button>
        )}

        {isProcessingStructure && (
          <span className="text-xs text-slate-400 italic">
            Deterministic PDF/DOCX parser running server-side...
          </span>
        )}

        {isProcessingAi && aiProgress && (
          <span className="text-xs text-purple-300 font-mono">
            {aiProgress.completed} / {aiProgress.total} clauses analyzed
          </span>
        )}
      </div>
    </div>
  );
}
