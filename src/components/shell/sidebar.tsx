'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { APP_CONFIG } from '@/config/app';
import {
  Shield,
  LayoutDashboard,
  FileText,
  FilePlus,
  BookOpen,
  FileBarChart,
  Settings,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);

  const navigation = [
    {
      group: 'Overview',
      items: [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      ],
    },
    {
      group: 'Reviews',
      items: [
        { name: 'All Reviews', href: '/reviews', icon: FileText },
        { name: 'New Review', href: '/reviews/new', icon: FilePlus },
      ],
    },
    {
      group: 'Knowledge',
      items: [
        { name: 'Knowledge Sources', href: '/knowledge', icon: BookOpen },
      ],
    },
    {
      group: 'Reports',
      items: [
        { name: 'Reports', href: '/reports', icon: FileBarChart },
      ],
    },
    {
      group: 'Administration',
      items: [
        { name: 'Settings', href: '/settings', icon: Settings },
      ],
    },
  ];

  return (
    <aside
      className={cn(
        'hidden md:flex flex-col border-r border-slate-800/80 bg-slate-950 transition-all duration-300 relative z-30 shrink-0',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/80">
        <Link href="/dashboard" className="flex items-center gap-3 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4 text-blue-400" />
          </div>
          {!collapsed && (
            <div className="flex flex-col overflow-hidden">
              <span className="font-bold text-sm text-white leading-none tracking-tight">{APP_CONFIG.name}</span>
              <span className="text-[10px] text-slate-400 font-medium truncate mt-1">Contract Intelligence</span>
            </div>
          )}
        </Link>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-6 h-6 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
        {navigation.map((group) => (
          <div key={group.group} className="space-y-1">
            {!collapsed && (
              <div className="px-2 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                {group.group}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    title={collapsed ? item.name : undefined}
                    className={cn(
                      'flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors relative group',
                      isActive
                        ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                    )}
                  >
                    <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200')} />
                    {!collapsed && <span>{item.name}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Scope Footer */}
      {!collapsed && (
        <div className="p-3 m-3 rounded-lg bg-slate-900/60 border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
          <div className="font-semibold text-slate-300 flex items-center gap-1.5">
            <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
            <span>AI Review Assistant</span>
          </div>
          <p className="text-[10px] text-slate-400 leading-tight">
            Human legal review is required for all material findings.
          </p>
        </div>
      )}
    </aside>
  );
}
