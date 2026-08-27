'use client';

import React from 'react';
import { KnowledgeSource } from '@/types';
import { ExternalLink, CheckCircle, Clock, Shield } from 'lucide-react';

interface KnowledgeSourceCardProps {
  source: KnowledgeSource;
}

export function KnowledgeSourceCard({ source }: KnowledgeSourceCardProps) {
  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'TIER_1':
        return <span className="bg-purple-900/60 text-purple-200 border border-purple-700 text-xs px-2.5 py-0.5 rounded-full font-medium">Tier 1 — Primary Legal</span>;
      case 'TIER_2':
        return <span className="bg-blue-900/60 text-blue-200 border border-blue-700 text-xs px-2.5 py-0.5 rounded-full font-medium">Tier 2 — Official Guidance</span>;
      case 'TIER_3':
      default:
        return <span className="bg-amber-900/60 text-amber-200 border border-amber-700 text-xs px-2.5 py-0.5 rounded-full font-medium">Tier 3 — Internal Playbook</span>;
    }
  };

  const isGlobal = !source.organizationId;

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition shadow-lg flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex flex-wrap gap-2 items-center">
            {getTierBadge(source.authorityTier)}
            {isGlobal ? (
              <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-xs px-2 py-0.5 rounded font-mono">Global Source</span>
            ) : (
              <span className="bg-slate-800 text-slate-300 border border-slate-700 text-xs px-2 py-0.5 rounded font-mono">Private Playbook</span>
            )}
          </div>
          <span className="text-xs text-slate-400 font-mono">v{source.version}</span>
        </div>

        <h3 className="text-lg font-semibold text-slate-100 mb-2">{source.title}</h3>

        <div className="space-y-1.5 text-xs text-slate-400 mb-4">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-slate-500" />
            <span>Authority: <strong className="text-slate-300 font-normal">{source.authority}</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Effective Date: <span className="font-mono text-slate-300">{source.effectiveDate}</span></span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
        <span className="flex items-center gap-1 text-emerald-400 font-mono">
          <CheckCircle className="w-3.5 h-3.5" />
          {source.chunkCount || 0} Chunks Ingested
        </span>

        {source.canonicalUrl ? (
          <a
            href={source.canonicalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-sky-400 hover:text-sky-300 font-medium transition"
          >
            Canonical Source <ExternalLink className="w-3 h-3" />
          </a>
        ) : (
          <span className="text-slate-500 italic">Internal Policy Document</span>
        )}
      </div>
    </div>
  );
}
