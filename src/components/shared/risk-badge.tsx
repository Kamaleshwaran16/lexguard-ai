import * as React from 'react';
import { FindingSeverity, RiskBand } from '@/types';
import { cn } from '@/lib/utils';
import { AlertOctagon, AlertTriangle, Info, ShieldAlert, ShieldCheck } from 'lucide-react';

export interface RiskBadgeProps {
  severity: FindingSeverity | RiskBand | string;
  showIcon?: boolean;
  className?: string;
}

export function RiskBadge({ severity, showIcon = true, className }: RiskBadgeProps) {
  const normalized = severity.toUpperCase();

  const configs: Record<string, { label: string; style: string; icon: React.ComponentType<{ className?: string }> }> = {
    CRITICAL: {
      label: 'CRITICAL RISK',
      style: 'bg-rose-500/10 text-rose-400 border-rose-500/30 font-bold',
      icon: ShieldAlert,
    },
    HIGH: {
      label: 'HIGH RISK',
      style: 'bg-orange-500/10 text-orange-400 border-orange-500/30 font-semibold',
      icon: AlertOctagon,
    },
    MEDIUM: {
      label: 'MEDIUM RISK',
      style: 'bg-amber-500/10 text-amber-400 border-amber-500/30 font-medium',
      icon: AlertTriangle,
    },
    LOW: {
      label: 'LOW RISK',
      style: 'bg-blue-500/10 text-blue-400 border-blue-500/30 font-normal',
      icon: ShieldCheck,
    },
    INFORMATIONAL: {
      label: 'INFORMATIONAL',
      style: 'bg-slate-500/10 text-slate-400 border-slate-500/30 font-normal',
      icon: Info,
    },
  };

  const config = configs[normalized] || {
    label: normalized,
    style: 'bg-slate-800 text-slate-300 border-slate-700',
    icon: Info,
  };

  const IconComponent = config.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs tracking-wide uppercase',
        config.style,
        className
      )}
    >
      {showIcon && <IconComponent className="w-3.5 h-3.5 shrink-0" />}
      <span>{config.label}</span>
    </span>
  );
}
