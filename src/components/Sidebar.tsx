import React from 'react';
import {
  LayoutDashboard,
  Calculator,
  SlidersHorizontal,
  MessageSquareText,
  FileSpreadsheet,
  BookOpen,
  LogOut,
  LogIn,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';

export type NavSection = 'overview' | 'calculator' | 'optimiser' | 'advisor' | 'reports' | 'guide';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'calculator', label: 'Tax Calculator', icon: Calculator },
  { id: 'optimiser', label: 'Optimiser', icon: SlidersHorizontal },
  { id: 'advisor', label: 'AI Advisor', icon: MessageSquareText },
  { id: 'reports', label: 'Saved & Reports', icon: FileSpreadsheet },
  { id: 'guide', label: 'Tax Guide', icon: BookOpen },
];

export function Sidebar({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
  user,
  authBusy,
  onSignIn,
  onSignOut,
}: SidebarProps) {
  const navContent = (
    <div className="flex flex-col h-full bg-[#0f172a] text-slate-200 select-none">
      <div className="px-6 py-5 border-b border-slate-800/80 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-display font-semibold text-base tracking-tight text-white whitespace-nowrap truncate">
            Tax Saving Assistant
          </div>
          <div className="text-xs text-slate-400 mt-0.5 whitespace-nowrap">
            FY 2025–26 · AY 2026–27
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main workspace navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80">
        {user ? (
          <div className="space-y-3">
            <div className="min-w-0">
              <div className="text-sm font-medium text-white truncate">
                {user.displayName || 'Taxpayer'}
              </div>
              <div className="text-xs text-slate-400 truncate">
                {user.email}
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs text-slate-400 leading-relaxed">
              Sign in with Google to save tax plans and compare scenarios across sessions.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-white bg-teal-700 hover:bg-teal-600 transition-colors disabled:opacity-50"
            >
              <LogIn className="w-3.5 h-3.5" />
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0 no-print">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[268px] max-w-[85vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
