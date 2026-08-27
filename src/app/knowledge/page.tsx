import { PageHeader } from '@/components/shared/page-header';
import { KnowledgeSourceCard } from '@/components/knowledge/knowledge-source-card';
import { RetrievalPreview } from '@/components/knowledge/retrieval-preview';
import { createClient } from '@/lib/supabase/server';
import { listActiveKnowledgeSources } from '@/lib/db/knowledge';
import { KnowledgeSource } from '@/types';
import { BookOpen, ShieldCheck } from 'lucide-react';

export default async function KnowledgePage() {
  let sources: KnowledgeSource[] = [];
  try {
    const supabase = await createClient();
    sources = await listActiveKnowledgeSources(supabase);
  } catch {
    sources = [];
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Knowledge Base' },
        ]}
        title="Compliance Knowledge Base & RAG Index"
        description="Approved, version-controlled statutory legal baselines, regulatory guidelines, and corporate procurement playbooks."
      />

      {/* RAG Retrieval Preview */}
      <RetrievalPreview />

      {/* Active Knowledge Sources */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-slate-200">
              Active Registered Knowledge Sources ({sources.length})
            </h2>
          </div>
          <span className="text-[10px] font-mono text-slate-500">
            Ingestion Status: ACTIVE
          </span>
        </div>

        {sources.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 bg-slate-900/60 border border-slate-800 rounded-xl space-y-2">
            <ShieldCheck className="w-8 h-8 text-slate-700 mx-auto" />
            <p>No active knowledge sources currently indexed in database.</p>
            <p className="text-[11px] text-slate-600">Run seed script `npx tsx scripts/seed_knowledge_base.ts` to populate statutory sources.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sources.map((s) => (
              <KnowledgeSourceCard key={s.id} source={s} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
