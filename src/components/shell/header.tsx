'use client';

import * as React from 'react';
import { Search, Bell, User, AlertTriangle, Menu, LogOut } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { MobileNav } from './mobile-nav';
import { createClient } from '@/lib/supabase/browser';
import { signoutAction } from '@/app/auth/actions';

export function Header() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [userEmail, setUserEmail] = React.useState<string | null>(null);

  React.useEffect(() => {
    async function loadUser() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.email) {
          setUserEmail(user.email);
        }
      } catch {
        // Fallback to default label
      }
    }
    loadUser();
  }, []);

  return (
    <>
      <header className="h-16 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between px-4 md:px-6">
        {/* Mobile menu trigger */}
        <div className="flex items-center gap-3 md:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            aria-label="Open mobile navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-sm text-white">LexGuard AI</span>
        </div>

        {/* Global Search Placeholder */}
        <div className="hidden md:flex items-center w-80 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none" />
          <Input
            type="search"
            placeholder="Search reviews, clauses, findings..."
            className="pl-9 bg-slate-900/60 border-slate-800 text-xs placeholder:text-slate-500 focus:bg-slate-950"
            disabled
          />
        </div>

        {/* Right Header Status & Controls */}
        <div className="flex items-center gap-4">
          {/* Disclaimer Pill */}
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[11px] font-medium text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>AI-Assisted Review Only — Human Legal Review Required</span>
          </div>

          {/* Environment Status Badge */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-mono text-[11px]">System Online</span>
          </div>

          {/* Notifications Placeholder */}
          <button
            className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 flex items-center justify-center relative"
            aria-label="Notifications"
            title="Notifications (Shell Placeholder)"
          >
            <Bell className="w-4 h-4" />
            <span className="w-2 h-2 rounded-full bg-blue-500 absolute top-1.5 right-1.5" />
          </button>

          {/* User Profile & Sign Out Controls */}
          <div className="flex items-center gap-3 pl-2 border-l border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 text-xs font-semibold">
                <User className="w-4 h-4" />
              </div>
              <div className="hidden md:flex flex-col text-left">
                <span className="text-xs font-semibold text-slate-200 leading-none">
                  {userEmail ? userEmail.split('@')[0] : 'Legal Reviewer'}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  {userEmail || 'Commercial Legal Team'}
                </span>
              </div>
            </div>

            <form action={signoutAction}>
              <button
                type="submit"
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition-colors"
                title="Sign Out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
}
