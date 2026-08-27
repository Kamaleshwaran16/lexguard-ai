import Link from 'next/link';
import { PageHeader } from '@/components/shared/page-header';
import { SectionHeader } from '@/components/shared/section-header';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/empty-state';
import { REVIEW_CONFIG } from '@/config/review';
import { FilePlus, FileText, BarChart3, BookOpen, Clock, Shield, CheckCircle2 } from 'lucide-react';

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Page Header */}
      <PageHeader
        title="Contract Review Workspace"
        description="Monitor document reviews, potential risks, and reviewer decisions across vendor service agreements."
        actions={
          <Link href="/reviews/new">
            <Button variant="primary" size="md">
              <FilePlus className="w-4 h-4 mr-1.5" />
              Create New Review
            </Button>
          </Link>
        }
      />

      {/* Summary Metrics Row (Clean Empty States) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/60 border-slate-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400 font-medium">Total Reviews</div>
              <div className="text-2xl font-bold text-white mt-1">0</div>
              <div className="text-[11px] text-slate-500 mt-0.5">No reviews created</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/60 border-slate-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400 font-medium">High Risk Issues</div>
              <div className="text-2xl font-bold text-white mt-1">0</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Requires analysis run</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <BarChart3 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/60 border-slate-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400 font-medium">Active KB Sources</div>
              <div className="text-2xl font-bold text-white mt-1">0</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Phase 6 Ingestion pending</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <BookOpen className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/60 border-slate-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400 font-medium">Pending Decisions</div>
              <div className="text-2xl font-bold text-white mt-1">0</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Human reviewer queue</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Recent Reviews & Scope Information */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Recent Reviews (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          <SectionHeader
            title="Recent Contract Reviews"
            description="Active first-pass reviews and analysis workspaces"
          />

          <EmptyState
            icon={FileText}
            title="No contract reviews yet"
            description="Start a new review by uploading a vendor agreement and selecting the Contract Risk + Data Protection profile."
            primaryAction={
              <Link href="/reviews/new">
                <Button size="sm">
                  <FilePlus className="w-4 h-4 mr-1.5" />
                  Create Your First Review
                </Button>
              </Link>
            }
          />
        </div>

        {/* Right Side: Active Scope & System Status (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="bg-slate-900/80 border-slate-800">
            <CardHeader className="py-4">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-400" />
                <span>Configured Review Profile</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1.5">
                <div className="font-semibold text-slate-200">
                  {REVIEW_CONFIG.primaryScope.contractType}
                </div>
                <div className="text-[11px] text-slate-400">
                  Profile: <span className="text-blue-400">{REVIEW_CONFIG.primaryScope.reviewProfile}</span>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Target Compliance Sources
                </div>
                <ul className="space-y-1">
                  {REVIEW_CONFIG.primaryScope.complianceSources.map((src, i) => (
                    <li key={i} className="flex items-center gap-1.5 text-[11px] text-slate-300">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>{src}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/40 border-slate-800">
            <CardHeader className="py-4">
              <CardTitle className="text-sm font-semibold">Risk Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-slate-400 leading-relaxed italic text-center py-4">
                Risk analytics and portfolio metrics will automatically surface after contract documents are uploaded and processed.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
