'use client';

import React, { useState, useTransition } from 'react';
import { RetrievedKnowledgeChunk } from '@/types';
import { testRetrievalQueryAction } from '@/app/reviews/actions';
import { Search, Loader2, BookOpen, ExternalLink, Hash, Award } from 'lucide-react';

export function RetrievalPreview() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RetrievedKnowledgeChunk[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setError(null);
    startTransition(async () => {
      try {
        const res = await testRetrievalQueryAction(query);
        if (res.data) {
          setResults(res.data as RetrievedKnowledgeChunk[]);
        } else if (res.error) {
          setError(res.error);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Retrieval failed';
        setError(msg);
      }
    });
  };

  const setSampleQuery = (text: string) => {
    setQuery(text);
  };

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'TIER_1':
        return <span className="bg-purple-950 text-purple-300 border border-purple-800 text-[10px] px-2 py-0.5 rounded font-medium">Tier 1 — Primary Legal</span>;
      case 'TIER_2':
        return <span className="bg-blue-950 text-blue-300 border border-blue-800 text-[10px] px-2 py-0.5 rounded font-medium">Tier 2 — Official Guidance</span>;
      case 'TIER_3':
      default:
        return <span className="bg-amber-950 text-amber-300 border border-amber-800 text-[10px] px-2 py-0.5 rounded font-medium">Tier 3 — Internal Playbook</span>;
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2.5 bg-sky-950/80 border border-sky-800/80 rounded-lg text-sky-400">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Hybrid RAG Knowledge Retrieval Preview</h2>
          <p className="text-xs text-slate-400">
            Search active statutory laws and risk playbooks using Cosine Vector Similarity + Lexical Search with Reciprocal Rank Fusion (RRF).
          </p>
        </div>
      </div>

      {/* Sample Query Suggestions */}
      <div className="mb-4 flex flex-wrap gap-2 items-center text-xs">
        <span className="text-slate-400 font-medium">Sample Queries:</span>
        <button
          type="button"
          onClick={() => setSampleQuery('24-hour breach notification')}
          className="bg-slate-800/80 hover:bg-slate-800 text-sky-300 border border-slate-700 px-2.5 py-1 rounded transition"
        >
          &quot;24-hour breach notification&quot;
        </button>
        <button
          type="button"
          onClick={() => setSampleQuery('audit rights and inspector access')}
          className="bg-slate-800/80 hover:bg-slate-800 text-sky-300 border border-slate-700 px-2.5 py-1 rounded transition"
        >
          &quot;audit rights and inspector access&quot;
        </button>
        <button
          type="button"
          onClick={() => setSampleQuery('unlimited liability indemnification cap')}
          className="bg-slate-800/80 hover:bg-slate-800 text-sky-300 border border-slate-700 px-2.5 py-1 rounded transition"
        >
          &quot;unlimited liability indemnification cap&quot;
        </button>
      </div>

      {/* Search Input Form */}
      <form onSubmit={handleSearch} className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter clause or regulatory search term..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500 transition"
          />
        </div>
        <button
          type="submit"
          disabled={isPending || !query.trim()}
          className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition flex items-center gap-2"
        >
          {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search RAG'}
        </button>
      </form>

      {error && (
        <div className="p-3 bg-red-950/50 border border-red-800 rounded-lg text-xs text-red-300 mb-4">
          {error}
        </div>
      )}

      {/* Results Display */}
      {results && (
        <div className="space-y-4 border-t border-slate-800/80 pt-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Retrieved Evidence Chunks ({results.length})</span>
            <span className="font-mono text-slate-500">RRF Fusion Formula: 1/(60+vRank) + 1/(60+lRank)</span>
          </div>

          {results.length === 0 ? (
            <p className="text-sm text-slate-400 italic py-4">No matching active knowledge chunks found for this query.</p>
          ) : (
            results.map((chunk, idx) => (
              <div key={chunk.chunkId || idx} className="bg-slate-950/80 border border-slate-800/90 rounded-lg p-4 font-sans space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/60 pb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getTierBadge(chunk.authorityTier)}
                    <span className="text-xs font-semibold text-slate-200">{chunk.sectionReference}</span>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="bg-slate-800 text-sky-300 px-2 py-0.5 rounded border border-slate-700 font-semibold">
                      RRF Score: {chunk.rrfScore.toFixed(4)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed font-mono bg-slate-900/60 p-3 rounded border border-slate-800">
                  {chunk.chunkText}
                </p>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <div className="flex items-center gap-3">
                    <span>Authority: <strong className="text-slate-300 font-normal">{chunk.authority}</strong></span>
                    <span className="flex items-center gap-1 font-mono text-slate-500">
                      <Hash className="w-3 h-3" /> Vector Rank #{chunk.vectorRank ?? 'N/A'} | Lexical Rank #{chunk.lexicalRank ?? 'N/A'}
                    </span>
                  </div>

                  {chunk.canonicalUrl ? (
                    <a
                      href={chunk.canonicalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-400 hover:underline flex items-center gap-1 font-mono"
                    >
                      Canonical Source <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-slate-500 italic flex items-center gap-1">
                      <Award className="w-3 h-3" /> Internal Policy Baseline
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
