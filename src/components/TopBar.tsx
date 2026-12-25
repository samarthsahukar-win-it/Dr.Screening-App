import React from 'react';
import { Menu } from 'lucide-react';
import type { ActiveView } from './Sidebar';

interface TopBarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onOpenMobileMenu: () => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onOpenMobileMenu,
  onPrimaryAction,
  primaryActionLabel,
}) => {
  const links: Array<{ id: ActiveView; label: string }> = [
    { id: 'screening', label: 'Screening App' },
    { id: 'stability', label: 'Stability Lab' },
    { id: 'website', label: 'Project Website' },
    { id: 'techstack', label: 'Java Tech Stack' },
  ];

  const viewTitles: Record<ActiveView, string> = {
    screening: 'Screening Console',
    stability: 'Stability & XAI Lab',
    website: 'Project Overview',
    techstack: 'Java Tech Stack',
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Single-line brand on mobile / active view label on desktop */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="lg:hidden font-display font-bold text-base text-slate-900 whitespace-nowrap shrink-0">
          Dr.Screening
        </span>
        <span className="hidden lg:inline font-display font-semibold text-sm text-slate-700 whitespace-nowrap shrink-0">
          {viewTitles[activeView]}
        </span>
      </div>

      {/* Zone 2: Clean single-line navigation links */}
      <nav aria-label="Top Navigation" className="hidden md:flex items-center gap-6">
        {links.map((link) => {
          const active = activeView === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => onSelectView(link.id)}
              className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                active
                  ? 'text-teal-700 border-teal-700'
                  : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onPrimaryAction}
          className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
        >
          {primaryActionLabel}
        </button>
      </div>
    </header>
  );
};
