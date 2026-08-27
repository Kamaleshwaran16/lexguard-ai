import { Button } from '@/components/ui/button';
import { APP_CONFIG } from '@/config/app';
import { Download, FileBarChart, AlertTriangle, CheckCircle2 } from 'lucide-react';

export interface ReportPreviewProps {
  reviewTitle: string;
  contractType: string;
  profileName: string;
  overallRiskScore?: number;
  riskBand?: string;
  generatedDate: string;
}

export function ReportPreviewView({
  reviewTitle,
  contractType,
  profileName,
  overallRiskScore,
  riskBand,
  generatedDate,
}: ReportPreviewProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Export Action Bar */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-800">
        <div className="flex items-center gap-2">
          <FileBarChart className="w-5 h-5 text-blue-400" />
          <span className="text-sm font-semibold text-white">Executive Contract Review Report</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm">
            <Download className="w-4 h-4 mr-1.5" />
            Export PDF
          </Button>
          <Button variant="secondary" size="sm">
            <Download className="w-4 h-4 mr-1.5" />
            Export DOCX
          </Button>
        </div>
      </div>

      {/* Report Document Paper Simulation */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-8 md:p-12 space-y-8 shadow-2xl">
        {/* Report Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-800 gap-4">
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">{APP_CONFIG.name}</h1>
            <p className="text-xs text-blue-400 font-medium mt-0.5">{APP_CONFIG.tagline}</p>
          </div>
          <div className="text-right text-xs text-slate-400 space-y-0.5">
            <div>Report Date: {generatedDate}</div>
            <div>Review Profile: {profileName}</div>
          </div>
        </div>

        {/* Executive Summary Section */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider text-slate-300">
            1. Executive Summary
          </h2>
          <div className="p-4 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-300 space-y-2 leading-relaxed">
            <p>
              This report summarizes the AI-assisted first-pass legal risk and compliance analysis conducted for <strong className="text-white">{reviewTitle}</strong> ({contractType}).
            </p>
            <p>
              The contract was evaluated against the configured review profile <strong className="text-white">{profileName}</strong>. All material observations require human legal reviewer validation.
            </p>
          </div>
        </div>

        {/* Risk Score Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-xs text-slate-400 font-medium">Overall Prioritization Score</div>
            <div className="text-2xl font-extrabold text-blue-400 mt-1">
              {overallRiskScore !== undefined ? `${overallRiskScore} / 100` : 'Pending Analysis'}
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-xs text-slate-400 font-medium">Calculated Risk Band</div>
            <div className="text-lg font-bold text-amber-400 mt-1">
              {riskBand || 'UNANALYZED'}
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-900 border border-slate-800">
            <div className="text-xs text-slate-400 font-medium">Human Oversight Status</div>
            <div className="text-xs font-semibold text-emerald-400 mt-2 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Human Decision Pending
            </div>
          </div>
        </div>

        {/* Mandatory Disclaimer Footer */}
        <div className="pt-6 border-t border-slate-800/80 text-center text-xs text-slate-500 space-y-1">
          <div className="flex items-center justify-center gap-1.5 text-amber-400 font-medium">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>AI-Assisted Review Only — Not Legal Advice</span>
          </div>
          <p className="text-[11px] text-slate-500 max-w-xl mx-auto">
            {APP_CONFIG.positioning.disclaimerText} This system does not replace qualified legal counsel.
          </p>
        </div>
      </div>
    </div>
  );
}
