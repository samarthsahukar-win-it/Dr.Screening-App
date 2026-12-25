import React from 'react';
import { ArrowRight, Layers, ShieldAlert, CheckCircle2 } from 'lucide-react';
import type { ScreeningResult } from '../core/types';
import { FundusHeatmapCanvas } from './FundusHeatmapCanvas';

interface StabilityXaiLabProps {
  baseImageUrl: string | null;
  result: ScreeningResult | null;
  onReturnToScreening: () => void;
}

export const StabilityXaiLab: React.FC<StabilityXaiLabProps> = ({
  baseImageUrl,
  result,
  onReturnToScreening,
}) => {
  if (!result || !baseImageUrl) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
        <Layers className="w-8 h-8 text-slate-400 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">
          Self-Challenge Stability &amp; Grad-CAM Lab
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Run or select a retinal screening case first to inspect brightness, contrast, and center-crop stability perturbations alongside Grad-CAM spatial consistency.
        </p>
        <button
          type="button"
          onClick={onReturnToScreening}
          className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors"
        >
          Open Screening Console
        </button>
      </div>
    );
  }

  const isUncertain = result.reliability.status === 'UNCERTAIN_HUMAN_REVIEW';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            PDF Sections 7 &amp; 8 · Robustness Experiment &amp; Visual Attribution
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Self-Challenge Stability &amp; Grad-CAM Lab
          </h1>
        </div>
        <button
          type="button"
          onClick={onReturnToScreening}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Back to Screening Console</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Summary Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs text-slate-500 block">Base Raw Model Score</span>
          <span className="mt-1 block text-2xl font-mono font-bold tabular-nums text-slate-900">
            {result.rawModelScore}%
          </span>
          <span className="text-xs text-slate-500">
            {result.predictedClass === 'POSSIBLE_DR_SIGNS'
              ? 'Possible DR signs'
              : 'No apparent signs'}
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs text-slate-500 block">Prediction Stability</span>
          <span
            className={`mt-1 block text-2xl font-mono font-bold tabular-nums ${
              result.predictionStability.level === 'Low'
                ? 'text-red-700'
                : result.predictionStability.level === 'Moderate'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
            }`}
          >
            {result.predictionStability.level}
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            Max shift: ±{result.predictionStability.maxScoreDelta}%
            {result.predictionStability.classFlipped ? ' · Class flipped' : ''}
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs text-slate-500 block">Grad-CAM IoU Consistency</span>
          <span
            className={`mt-1 block text-2xl font-mono font-bold tabular-nums ${
              result.explanationConsistency.level === 'Low'
                ? 'text-red-700'
                : result.explanationConsistency.level === 'Moderate'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
            }`}
          >
            {result.explanationConsistency.iouScore}%
          </span>
          <span className="text-xs text-slate-500">
            Spatial focus overlap ({result.explanationConsistency.level})
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs text-slate-500 block">Conservative Gate Decision</span>
          <div className="mt-1.5 flex items-center gap-1.5">
            {isUncertain ? (
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
            )}
            <span
              className={`text-sm font-bold ${
                isUncertain ? 'text-amber-800' : 'text-emerald-800'
              }`}
            >
              {isUncertain ? 'UNCERTAIN / REVIEW' : 'ACCEPTABLE DISPLAY'}
            </span>
          </div>
          <span className="text-xs text-slate-500 block mt-0.5">
            Stability does not prove correctness; instability flags risk.
          </span>
        </div>
      </div>

      {/* 4-Panel Perturbation Comparison Grid */}
      <section aria-label="Perturbation Visual Comparison" className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Original Input vs Controlled Self-Challenge Perturbations
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Original Baseline */}
          <article className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">0. Original Input</span>
              <span className="font-mono tabular-nums text-slate-500">Baseline</span>
            </div>
            <FundusHeatmapCanvas
              imageSrc={baseImageUrl}
              regions={result.gradCamRegions}
              showHeatmap={true}
              heatmapOpacity={0.65}
              size={260}
              showCrosshairCoords={false}
              altLabel="Original retinal image with Grad-CAM"
            />
            <div className="space-y-1 text-xs">
              <div className="flex items-center justify-between font-mono tabular-nums">
                <span className="text-slate-500">Raw score:</span>
                <span className="font-semibold text-slate-900">{result.rawModelScore}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Class:</span>
                <span className="font-medium text-slate-800">
                  {result.predictedClass === 'POSSIBLE_DR_SIGNS' ? 'Possible DR' : 'No Apparent'}
                </span>
              </div>
            </div>
          </article>

          {/* 3 Controlled Perturbations */}
          {result.perturbations.map((p, index) => {
            const largeShift = Math.abs(p.deltaFromBase) >= 15 || p.predictedClass !== result.predictedClass;
            return (
              <article
                key={p.id}
                className={`bg-white rounded-lg p-4 space-y-3 border ${
                  largeShift ? 'border-amber-300' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 truncate">
                    {index + 1}. {p.label}
                  </span>
                  <span
                    className={`font-mono tabular-nums shrink-0 font-semibold ${
                      largeShift ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {p.deltaFromBase >= 0 ? `+${p.deltaFromBase}%` : `${p.deltaFromBase}%`}
                  </span>
                </div>
                <FundusHeatmapCanvas
                  imageSrc={p.previewDataUrl ?? baseImageUrl}
                  regions={p.regions}
                  showHeatmap={true}
                  heatmapOpacity={0.65}
                  size={260}
                  showCrosshairCoords={false}
                  altLabel={`${p.label} perturbation with Grad-CAM`}
                />
                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between font-mono tabular-nums">
                    <span className="text-slate-500">Perturbed score:</span>
                    <span className="font-semibold text-slate-900">{p.rawScore}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Class:</span>
                    <span
                      className={`font-medium ${
                        p.predictedClass !== result.predictedClass
                          ? 'text-red-700 font-semibold'
                          : 'text-slate-800'
                      }`}
                    >
                      {p.predictedClass === 'POSSIBLE_DR_SIGNS' ? 'Possible DR' : 'No Apparent'}
                      {p.predictedClass !== result.predictedClass ? ' (FLIPPED)' : ''}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 pt-1">{p.description}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Observations & Explainability Caveat */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Visual Observations &amp; Explainability Boundaries
        </h2>
        <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
          {result.visualObservations.map((obs, i) => (
            <li key={i}>{obs}</li>
          ))}
        </ul>
        <p className="text-xs text-slate-500 pt-2 border-t border-slate-200">
          Note: Grad-CAM regions illustrate which spatial neighborhoods influenced the neural network&apos;s output score. They do not confirm clinical pathology or replace ophthalmologist evaluation.
        </p>
      </section>
    </div>
  );
};
