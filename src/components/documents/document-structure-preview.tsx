'use client';

import * as React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Layers, FileText, ListOrdered, ChevronRight } from 'lucide-react';

export interface DocumentSectionInfo {
  id: string;
  sectionNumber: string | null;
  headingTitle: string;
  sequenceOrder: number;
}

export interface DocumentStructurePreviewProps {
  pageCount: number;
  sections: DocumentSectionInfo[];
  clauseCount: number;
}

export function DocumentStructurePreview({
  pageCount,
  sections,
  clauseCount,
}: DocumentStructurePreviewProps) {
  return (
    <Card className="bg-slate-900/80 border-slate-800 shadow-xl">
      <CardHeader className="py-4">
        <CardTitle className="text-sm font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-400" />
            <span>Extracted Document Structure</span>
          </div>

          <div className="flex items-center gap-3 text-xs font-normal text-slate-400">
            <span className="flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <strong className="text-white">{pageCount}</strong> Pages
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <strong className="text-white">{sections.length}</strong> Sections
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <ListOrdered className="w-3.5 h-3.5 text-emerald-400" />
              <strong className="text-white">{clauseCount}</strong> Clauses
            </span>
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="text-xs font-semibold text-slate-300">Detected Section Hierarchy</div>

        {sections.length === 0 ? (
          <div className="p-4 rounded-lg bg-slate-950/50 border border-slate-800 text-xs text-slate-400 italic">
            No sections detected yet. Run structure analysis to extract document sections.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {sections.map((sec) => (
              <div
                key={sec.id || sec.sequenceOrder}
                className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between text-xs hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded bg-slate-800 text-[10px] font-mono text-slate-300 flex items-center justify-center shrink-0">
                    {sec.sequenceOrder}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-200 truncate">
                      {sec.sectionNumber ? `${sec.sectionNumber} — ` : ''}
                      {sec.headingTitle}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
