'use client';

import * as React from 'react';
import { Clause, ClauseIntelligence } from '@/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ListOrdered, ShieldCheck, FileText, Search, X, Sparkles, CheckCircle2, Circle } from 'lucide-react';
import { getClauseIntelligenceAction } from '@/app/reviews/actions';

export interface ClauseInspectorProps {
  clauses: Clause[];
}

export function ClauseInspector({ clauses }: ClauseInspectorProps) {
  const [selectedClause, setSelectedClause] = React.useState<Clause | null>(clauses[0] || null);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [aiIntelligence, setAiIntelligence] = React.useState<ClauseIntelligence | null>(null);
  const [isLoadingAi, setIsLoadingAi] = React.useState(false);

  const filteredClauses = React.useMemo(() => {
    if (!searchQuery.trim()) return clauses;
    const q = searchQuery.toLowerCase();
    return clauses.filter(
      (c) =>
        c.stableClauseId.toLowerCase().includes(q) ||
        c.rawText.toLowerCase().includes(q) ||
        (c.sectionTitle && c.sectionTitle.toLowerCase().includes(q))
    );
  }, [clauses, searchQuery]);

  // Fetch AI intelligence when selected clause changes
  React.useEffect(() => {
    if (!selectedClause) {
      setAiIntelligence(null);
      return;
    }

    let isMounted = true;
    setIsLoadingAi(true);

    getClauseIntelligenceAction(selectedClause.id).then((res) => {
      if (isMounted) {
        if (res.data) {
          setAiIntelligence(res.data as ClauseIntelligence);
        } else {
          setAiIntelligence(null);
        }
        setIsLoadingAi(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [selectedClause]);

  return (
    <Card className="bg-slate-900/80 border-slate-800 shadow-xl overflow-hidden">
      <CardHeader className="py-4 flex flex-row items-center justify-between gap-4 flex-wrap">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <ListOrdered className="w-4 h-4 text-emerald-400" />
          <span>Extracted Clauses ({clauses.length})</span>
        </CardTitle>

        {/* Client-side Search over Extracted Clause Text */}
        <div className="relative min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search clause text..."
            className="w-full pl-8 pr-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </CardHeader>

      <CardContent className="p-0 grid grid-cols-1 lg:grid-cols-12 border-t border-slate-800 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
        {/* Clause List Listbox (5 cols) */}
        <div className="lg:col-span-5 max-h-[460px] overflow-y-auto divide-y divide-slate-800/60 p-2 space-y-1">
          {filteredClauses.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No matching clauses found.
            </div>
          ) : (
            filteredClauses.map((c) => {
              const isSelected = selectedClause?.id === c.id;
              const pageRangeStr = c.pageStart === c.pageEnd ? `Page ${c.pageStart}` : `Pages ${c.pageStart}–${c.pageEnd}`;

              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedClause(c)}
                  className={`w-full text-left p-3 rounded-lg transition-colors flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-blue-600/15 border border-blue-500/30'
                      : 'hover:bg-slate-800/40 border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-blue-400 font-semibold truncate">
                      {c.stableClauseId}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium shrink-0 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                      {pageRangeStr}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed font-sans">
                    {c.rawText}
                  </p>

                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                    <span className="truncate">
                      {c.sectionTitle ? `Section: ${c.sectionTitle}` : ''}
                    </span>
                    {c.classifiedCategory && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-300 font-mono font-medium uppercase text-[9px]">
                        {c.classifiedCategory.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Clause Detail Viewer (7 cols) */}
        <div className="lg:col-span-7 p-5 space-y-4 max-h-[460px] overflow-y-auto">
          {selectedClause ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-blue-400">
                      {selectedClause.stableClauseId}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-800 border border-slate-700 text-slate-300">
                      {selectedClause.pageStart === selectedClause.pageEnd
                        ? `Page ${selectedClause.pageStart}`
                        : `Pages ${selectedClause.pageStart}–${selectedClause.pageEnd}`}
                    </span>
                  </div>

                  {selectedClause.sectionTitle && (
                    <div className="text-xs text-slate-400 mt-1 font-medium">
                      Section: <span className="text-slate-200">{selectedClause.sectionTitle}</span>
                    </div>
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedClause(null)}
                  className="lg:hidden"
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>

              {/* AI Clause Intelligence Banner */}
              {isLoadingAi ? (
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
                  <span>Loading AI classification metadata...</span>
                </div>
              ) : aiIntelligence ? (
                <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-800/40 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-purple-800/30 pb-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      <span className="text-xs font-semibold text-purple-200">AI Classified</span>
                    </div>
                    <span className="text-[10px] font-mono text-purple-300/80 bg-purple-900/40 px-2 py-0.5 rounded border border-purple-700/40">
                      Model: {aiIntelligence.modelName} | Prompt: v1.0
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Category</span>
                      <span className="font-semibold text-blue-300 uppercase text-[11px]">
                        {aiIntelligence.category.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Clause Type</span>
                      <span className="font-semibold text-purple-300 uppercase text-[11px]">
                        {aiIntelligence.clauseType}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">AI Confidence</span>
                      <span className="font-semibold text-emerald-300 text-[11px]">
                        {Math.round(aiIntelligence.confidence * 100)}% AI confidence
                      </span>
                    </div>
                  </div>

                  {/* Semantic Attributes Checklist */}
                  <div className="pt-2 border-t border-purple-800/30 space-y-1.5">
                    <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider block">
                      Semantic Attributes
                    </span>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                      {Object.entries(aiIntelligence.attributes || {}).map(([key, val]) => (
                        <div key={key} className="flex items-center gap-1.5">
                          {val ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                          )}
                          <span className={val ? 'text-slate-200 font-medium' : 'text-slate-500'}>
                            {key.replace(/contains/, '').replace(/([A-Z])/g, ' $1').trim()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Raw Source Text Box */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
                  <span className="flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-400" />
                    Raw Extracted Source Text
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    {selectedClause.rawText.length} characters
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 leading-relaxed max-h-[220px] overflow-y-auto whitespace-pre-wrap selection:bg-blue-600 selection:text-white">
                  {selectedClause.rawText}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                <span>
                  Exact contractual wording preserved without LLM modification.
                </span>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-slate-500 space-y-2">
              <FileText className="w-8 h-8 text-slate-700 mx-auto" />
              <p>Select a clause from the left list to inspect its source text and page mapping.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
