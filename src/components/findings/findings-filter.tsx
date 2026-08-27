'use client';

import { Search, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

export interface FindingsFilterProps {
  onSearchChange?: (val: string) => void;
  onSeverityChange?: (val: string) => void;
  onStatusChange?: (val: string) => void;
  onCategoryChange?: (val: string) => void;
}

export function FindingsFilter({
  onSearchChange,
  onSeverityChange,
  onStatusChange,
  onCategoryChange,
}: FindingsFilterProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-xl bg-slate-900/60 border border-slate-800">
      <div className="relative w-full sm:w-72">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
        <Input
          type="search"
          placeholder="Filter findings by keyword..."
          className="pl-9 text-xs"
          onChange={(e) => onSearchChange?.(e.target.value)}
        />
      </div>

      <div className="flex items-center gap-2.5 w-full sm:w-auto">
        <div className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0">
          <Filter className="w-3.5 h-3.5" />
          <span>Filters:</span>
        </div>

        <Select className="text-xs w-32" onChange={(e) => onSeverityChange?.(e.target.value)}>
          <option value="ALL">All Severities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
          <option value="INFORMATIONAL">Informational</option>
        </Select>

        <Select className="text-xs w-32" onChange={(e) => onStatusChange?.(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="NEW">Unreviewed</option>
          <option value="IN_REVIEW">In Review</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="DISMISSED">Dismissed</option>
          <option value="EDITED">Edited</option>
          <option value="ESCALATED">Escalated</option>
        </Select>

        <Select className="text-xs w-36" onChange={(e) => onCategoryChange?.(e.target.value)}>
          <option value="ALL">All Categories</option>
          <option value="data_protection">Data Protection</option>
          <option value="liability">Liability</option>
          <option value="confidentiality">Confidentiality</option>
          <option value="termination">Termination</option>
          <option value="intellectual_property">IP Rights</option>
        </Select>
      </div>
    </div>
  );
}
