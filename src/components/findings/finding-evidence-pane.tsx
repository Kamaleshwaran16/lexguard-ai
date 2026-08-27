import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { RiskBadge } from '@/components/shared/risk-badge';
import { FindingStatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { FindingStatus } from '@/types';
import { FileText, BookOpen, AlertTriangle, CheckCircle2, XCircle, ArrowUpRight, Edit3 } from 'lucide-react';

export interface FindingDetailProps {
  id: string;
  category: string;
  issueType: string;
  severity: string;
  confidence: number;
  findingStatement: string;
  rationale: string;
  recommendation: string;
  status: string;
  clauseId: string;
  pageNumber: number;
  clauseText: string;
  knowledgeSourceTitle?: string;
  knowledgeSectionRef?: string;
  knowledgeExcerpt?: string;
  remediationDraft?: string;
}

export function FindingEvidencePane({ finding }: { finding: FindingDetailProps }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Pane: Contract Evidence Viewer (5 cols) */}
      <Card className="lg:col-span-6 bg-slate-950 border-slate-800">
        <CardHeader className="bg-slate-900/60 flex flex-row items-center justify-between py-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-400" />
            <CardTitle className="text-sm font-semibold">Contract Evidence Viewer</CardTitle>
          </div>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
            Page {finding.pageNumber} • {finding.clauseId}
          </span>
        </CardHeader>

        <CardContent className="p-5 space-y-4">
          <div className="text-xs text-slate-400 font-medium">Exact Contract Clause Passage:</div>

          <div className="p-4 rounded-lg bg-slate-900 border-l-4 border-amber-500 text-xs text-slate-200 leading-relaxed font-mono whitespace-pre-wrap shadow-inner">
            &ldquo;{finding.clauseText}&rdquo;
          </div>

          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-2 border-t border-slate-800">
            <AlertTriangle className="w-3 h-3 text-amber-400" />
            <span>Passage extracted deterministically during Phase 4 document parsing.</span>
          </div>
        </CardContent>
      </Card>

      {/* Right Pane: Finding Details & Human Review Controls (7 cols) */}
      <Card className="lg:col-span-6 bg-slate-900/70 border-slate-800">
        <CardHeader className="bg-slate-900 flex flex-row items-center justify-between py-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <RiskBadge severity={finding.severity} />
              <FindingStatusBadge status={finding.status as FindingStatus} />
            </div>
            <CardTitle className="text-base font-bold text-white mt-1">
              {finding.findingStatement}
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {/* AI Rationale & Explanation */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Analysis Rationale</div>
            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-lg border border-slate-800">
              {finding.rationale}
            </p>
          </div>

          {/* Retrieved Compliance Reference */}
          {finding.knowledgeSourceTitle && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300 uppercase tracking-wide flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-400" />
                Retrieved Compliance Knowledge Reference
              </div>
              <div className="p-3.5 rounded-lg bg-blue-950/20 border border-blue-500/20 text-xs space-y-1.5">
                <div className="font-semibold text-blue-300">{finding.knowledgeSourceTitle}</div>
                <div className="text-[11px] text-blue-400 font-mono">{finding.knowledgeSectionRef}</div>
                {finding.knowledgeExcerpt && (
                  <p className="text-[11px] text-slate-300 italic">&ldquo;{finding.knowledgeExcerpt}&rdquo;</p>
                )}
              </div>
            </div>
          )}

          {/* Action Recommendation */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Suggested Action</div>
            <p className="text-xs text-emerald-400 font-medium bg-emerald-950/20 p-3 rounded-lg border border-emerald-500/20">
              {finding.recommendation}
            </p>
          </div>

          {/* AI Remediation Draft */}
          {finding.remediationDraft && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-purple-300 uppercase tracking-wide">AI-Suggested Revision Draft</div>
              <div className="p-3 rounded-lg bg-purple-950/20 border border-purple-500/20 text-xs text-purple-200 font-mono">
                {finding.remediationDraft}
              </div>
            </div>
          )}

          {/* Human Review Decision Buttons */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="text-xs font-semibold text-white">Human Review Decision Action</div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm">
                <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-400" />
                Confirm Finding
              </Button>

              <Button variant="outline" size="sm">
                <XCircle className="w-4 h-4 mr-1.5 text-slate-400" />
                Dismiss Finding
              </Button>

              <Button variant="secondary" size="sm">
                <Edit3 className="w-4 h-4 mr-1.5 text-purple-400" />
                Edit Severity
              </Button>

              <Button variant="danger" size="sm">
                <ArrowUpRight className="w-4 h-4 mr-1.5" />
                Escalate to Legal
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
