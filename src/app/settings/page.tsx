import { PageHeader } from '@/components/shared/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Settings, Cpu, Lock } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Settings' },
        ]}
        title="Platform & Review Settings"
        description="Configure workspace preferences, security controls, and review profile defaults."
      />

      <div className="space-y-6">
        {/* Review Preferences */}
        <Card className="bg-slate-900/60 border-slate-800">
          <CardHeader>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Settings className="w-4 h-4 text-blue-400" />
              <span>Review Preferences</span>
            </CardTitle>
            <CardDescription>Default jurisdiction and contract profile settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Default Contract Type</label>
                <Select defaultValue="VENDOR_AGREEMENT">
                  <option value="VENDOR_AGREEMENT">Vendor Service Agreement</option>
                  <option value="NDA">Non-Disclosure Agreement (NDA)</option>
                  <option value="DPA">Data Processing Addendum (DPA)</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Default Jurisdiction</label>
                <Select defaultValue="US-DELAWARE">
                  <option value="US-DELAWARE">US-Delaware Baseline with EU-GDPR Annex</option>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Configuration Placeholder */}
        <Card className="bg-slate-900/60 border-slate-800">
          <CardHeader>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              <span>AI Provider Configuration</span>
            </CardTitle>
            <CardDescription>Managed LLM abstraction adapter settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Configured Provider</label>
                <Input value="OpenAI Adapter (Configured via .env)" disabled />
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Vector Embedding Model</label>
                <Input value="text-embedding-3-small (1536 dims)" disabled />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Security & Data Privacy */}
        <Card className="bg-slate-900/60 border-slate-800">
          <CardHeader>
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              <span>Security & Data Governance</span>
            </CardTitle>
            <CardDescription>Document retention and tenant security controls</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="font-semibold text-slate-200">Row-Level Security (RLS)</div>
              <p className="text-[11px] text-slate-400">Multi-tenant boundary strictly isolated by organization_id on all tables.</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="font-semibold text-slate-200">Document Retention Policy</div>
              <p className="text-[11px] text-slate-400">30-day auto-purge of raw PDF/DOCX binaries, retaining review metadata and reports.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
