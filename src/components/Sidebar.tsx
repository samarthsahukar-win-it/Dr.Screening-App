import React from 'react';
import {
  Activity,
  Code2,
  Download,
  Globe,
  Layers,
  ScanEye,
  X,
} from 'lucide-react';
import { JAVA_TECH_STACK } from '../data/javaTechStack';

export type ActiveView = 'screening' | 'stability' | 'website' | 'techstack';

interface SidebarProps {
  activeView: ActiveView;
  selectedTechId: string;
  onSelectView: (view: ActiveView) => void;
  onSelectTech: (techId: string) => void;
  onDownloadJavaZip: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  selectedTechId,
  onSelectView,
  onSelectTech,
  onDownloadJavaZip,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems: Array<{ id: ActiveView; label: string; icon: React.ReactNode }> = [
    { id: 'screening', label: 'Screening App', icon: <ScanEye className="w-4 h-4 shrink-0" /> },
    { id: 'stability', label: 'Stability & XAI Lab', icon: <Layers className="w-4 h-4 shrink-0" /> },
    { id: 'website', label: 'Project Website', icon: <Globe className="w-4 h-4 shrink-0" /> },
  ];

  const handleNavClick = (view: ActiveView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const handleTechClick = (techId: string) => {
    onSelectTech(techId);
    onSelectView('techstack');
    onCloseMobile();
  };

  const sidebarContent = (
    <aside
      aria-label="Primary Navigation and Tech Stack"
      className="flex flex-col h-full w-[268px] bg-white border-r border-slate-200 select-none"
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('screening')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
        >
          <span className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4" />
          </span>
          <span className="font-display font-bold text-lg tracking-tight text-slate-900 whitespace-nowrap">
            Dr.Screening
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Navigation + Tech Stack */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav aria-label="Application Views">
          <p className="px-2.5 mb-2 text-[11px] font-semibold tracking-wider uppercase text-slate-400">
            Workspace
          </p>
          <ul className="space-y-1">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <nav aria-label="Java Tech Stack Inspector">
          <div className="px-2.5 mb-2 flex items-center justify-between">
            <p className="text-[11px] font-semibold tracking-wider uppercase text-slate-400">
              Tech Stack (Java + AI)
            </p>
            <span className="text-[11px] font-mono tabular-nums text-slate-400">
              {JAVA_TECH_STACK.length}
            </span>
          </div>
          <ul className="space-y-0.5">
            {JAVA_TECH_STACK.map((tech) => {
              const isActive = activeView === 'techstack' && selectedTechId === tech.id;
              return (
                <li key={tech.id}>
                  <button
                    type="button"
                    onClick={() => handleTechClick(tech.id)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-[13px] transition-colors text-left ${
                      isActive
                        ? 'bg-slate-900 text-white font-medium'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Code2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <span className="truncate">{tech.shortLabel}</span>
                    </span>
                    <span
                      className={`text-[10px] font-mono shrink-0 ${
                        isActive ? 'text-teal-300' : 'text-slate-400'
                      }`}
                    >
                      {tech.layer === 'Frontend UI'
                        ? 'UI'
                        : tech.layer === 'Backend API'
                          ? 'API'
                          : tech.layer === 'AI Inference'
                            ? 'AI'
                            : tech.layer === 'Vision & XAI'
                              ? 'CV'
                              : tech.layer === 'Language & Safety'
                                ? 'i18n'
                                : 'POM'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Bottom Action & Educational Scope Notice */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/80 space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={onDownloadJavaZip}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Download Java Project (.zip)</span>
        </button>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Educational &amp; research prototype only · AI is not a doctor.
        </p>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
