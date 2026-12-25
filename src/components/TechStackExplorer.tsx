import React, { useState } from 'react';
import { Check, Copy, Download, ExternalLink, FileCode2 } from 'lucide-react';
import { JAVA_TECH_STACK } from '../data/javaTechStack';

interface TechStackExplorerProps {
  selectedTechId: string;
  onSelectTech: (techId: string) => void;
  onDownloadJavaZip: () => void;
}

export const TechStackExplorer: React.FC<TechStackExplorerProps> = ({
  selectedTechId,
  onSelectTech,
  onDownloadJavaZip,
}) => {
  const [copied, setCopied] = useState(false);

  const selected =
    JAVA_TECH_STACK.find((item) => item.id === selectedTechId) ?? JAVA_TECH_STACK[0];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(selected.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSingleFile = () => {
    const filename = selected.filePath.split('/').pop() ?? `${selected.id}.java`;
    const blob = new Blob([selected.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const codeLines = selected.code.split('\n');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Teacher &amp; Evaluator Architecture View · Java 21 + AI Stack
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Java Tech Stack &amp; Source Modules
          </h1>
        </div>

        <button
          type="button"
          onClick={onDownloadJavaZip}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Download Complete Java Project (.zip)</span>
        </button>
      </div>

      {/* Horizontal Module Quick-Switcher */}
      <div
        role="tablist"
        aria-label="Java Tech Stack Modules"
        className="flex flex-wrap gap-1.5 p-1.5 bg-slate-100 rounded-lg border border-slate-200"
      >
        {JAVA_TECH_STACK.map((item) => {
          const active = item.id === selected.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectTech(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Selected Technology Overview Card */}
      <section
        aria-label={`${selected.name} Specification`}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
              <span>{selected.layer}</span>
              <span aria-hidden="true">·</span>
              <span>{selected.artifactName}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900">{selected.name}</h2>
            <p className="text-xs font-medium text-teal-800">{selected.pipelineStage}</p>
          </div>

          {selected.officialUrl && (
            <a
              href={selected.officialUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Official Docs</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Role in Dr.Screening
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">{selected.summary}</p>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Why Chosen for 2nd-Year Java + AI Scope
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">{selected.whyChosen}</p>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-800">Key APIs / Classes:</span>
          {selected.keyClasses.map((cls, idx) => (
            <React.Fragment key={cls}>
              <code className="font-mono text-slate-800">{cls}</code>
              {idx < selected.keyClasses.length - 1 && (
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* Java Source Code Viewer */}
      <section
        aria-label="Java Source Code Viewer"
        className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden"
      >
        <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-300 min-w-0">
            <FileCode2 className="w-4 h-4 text-teal-400 shrink-0" />
            <span className="truncate">{selected.filePath}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded transition-colors whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSingleFile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download File</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[540px] p-4 text-xs font-mono leading-relaxed text-slate-200">
          <table className="w-full border-collapse">
            <tbody>
              {codeLines.map((line, idx) => (
                <tr key={idx} className="hover:bg-slate-900/70">
                  <td className="select-none pr-4 text-right text-slate-500 w-10 tabular-nums align-top">
                    {idx + 1}
                  </td>
                  <td className="whitespace-pre text-slate-100">{line || ' '}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
