import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
  Play,
  ShieldAlert,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  localizeScreeningResult,
  SUPPORTED_LANGUAGES,
} from '../core/multilingualLayer';
import type {
  ResearchDatasetCase,
  ScreeningResult,
  SupportedLanguage,
} from '../core/types';
import { RESEARCH_DATASET_CASES } from '../data/researchCases';
import type { PreparedImagePayload } from '../utils/canvasPipeline';
import { FundusHeatmapCanvas } from './FundusHeatmapCanvas';

interface ScreeningWorkspaceProps {
  selectedCaseId: string | 'custom';
  customImageName: string | null;
  preparedImage: PreparedImagePayload | null;
  result: ScreeningResult | null;
  isRunning: boolean;
  pipelineStepIndex: number;
  apiError: string | null;
  language: SupportedLanguage;
  onSelectLanguage: (lang: SupportedLanguage) => void;
  onSelectResearchCase: (researchCase: ResearchDatasetCase) => void;
  onUploadCustomFile: (file: File) => void;
  onRunLiveScreening: () => void;
  onRunBenchmarkFallback: () => void;
  onOpenStabilityLab: () => void;
}

const SIMPLE_CASE_TITLES: Record<string, { title: string; subtitle: string }> = {
  'case-dr-01': {
    title: 'Sample 1: Healthy Eye',
    subtitle: 'Clear retinal photo',
  },
  'case-dr-02': {
    title: 'Sample 2: Possible DR Signs',
    subtitle: 'Visible spots near macula',
  },
  'case-dr-03': {
    title: 'Sample 3: Blurry / Dark Photo',
    subtitle: 'Shows when AI says Uncertain',
  },
  'case-dr-04': {
    title: 'Sample 4: Camera Glare',
    subtitle: 'Light glare confuses AI',
  },
};

export const ScreeningWorkspace: React.FC<ScreeningWorkspaceProps> = ({
  selectedCaseId,
  customImageName,
  preparedImage,
  result,
  isRunning,
  pipelineStepIndex,
  apiError,
  language,
  onSelectLanguage,
  onSelectResearchCase,
  onUploadCustomFile,
  onRunLiveScreening,
  onRunBenchmarkFallback,
  onOpenStabilityLab,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());

  const [showHeatmap, setShowHeatmap] = useState(true);
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.6);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  const [ttsState, setTtsState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [ttsError, setTtsError] = useState<string | null>(null);

  const localized = result ? localizeScreeningResult(result, language) : null;

  const stopAudioPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setTtsState('idle');
  };

  // Stop audio whenever case or language changes
  useEffect(() => {
    stopAudioPlayback();
    setTtsError(null);
  }, [result?.caseId, result?.timestamp, language]);

  useEffect(() => {
    return () => {
      stopAudioPlayback();
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadCustomFile(file);
    }
    e.target.value = '';
  };

  const playAudioUrl = (audioUrl: string) => {
    stopAudioPlayback();
    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    audio.onended = () => {
      setTtsState('idle');
      audioRef.current = null;
    };
    audio.onerror = () => {
      setTtsState('idle');
      audioRef.current = null;
      setTtsError('Could not play the audio clip in this browser.');
    };
    setTtsState('playing');
    void audio.play().catch(() => {
      setTtsState('idle');
      setTtsError('Audio playback was blocked or unavailable in this browser.');
    });
  };

  const handleSpeakToggle = async () => {
    if (!localized || !result) return;

    if (ttsState === 'playing' || ttsState === 'loading') {
      stopAudioPlayback();
      return;
    }

    setTtsError(null);
    const cacheKey = `${result.caseId}:${result.reliability.summaryCode}:${language}`;
    const cachedUrl = audioCacheRef.current.get(cacheKey);
    if (cachedUrl) {
      playAudioUrl(cachedUrl);
      return;
    }

    setTtsState('loading');
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: localized.voiceScript,
          languageName: localized.englishLanguageName,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.audioBase64) {
        throw new Error(payload?.error || 'Natural voice generator unavailable');
      }

      const dataUrl = `data:${payload.mimeType || 'audio/wav'};base64,${payload.audioBase64}`;
      audioCacheRef.current.set(cacheKey, dataUrl);
      playAudioUrl(dataUrl);
    } catch (err) {
      setTtsState('idle');
      setTtsError(
        err instanceof Error
          ? err.message
          : 'Natural voice audio is unavailable right now.'
      );
    }
  };

  const isUncertain = result?.reliability.status === 'UNCERTAIN_HUMAN_REVIEW';

  const runningLabels = [
    'Checking photo clarity...',
    'Analyzing retinal scan...',
    'Testing stability...',
    'Mapping AI focus areas...',
    'Verifying safety checks...',
    'Preparing result...',
  ];

  return (
    <div className="space-y-6">
      {/* Clean User-Friendly Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Check a Retinal Eye Photo
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Pick a sample eye scan or upload your own photo. Dr.Screening checks photo clarity, highlights areas of interest, and tells you when a doctor should review it.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Upload Photo</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            aria-label="Upload retinal fundus image"
            className="sr-only"
          />
          <button
            type="button"
            onClick={onRunLiveScreening}
            disabled={isRunning || !preparedImage}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            {isRunning ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Play className="w-4 h-4 shrink-0" />
            )}
            <span>{isRunning ? 'Checking...' : 'Check Eye Photo'}</span>
          </button>
        </div>
      </div>

      {/* Step 1: Simple Sample Selector */}
      <section aria-label="Public Research Dataset Cases" className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">
            1. Choose a Sample Eye Scan {selectedCaseId === 'custom' && customImageName ? `· Active: ${customImageName}` : ''}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {RESEARCH_DATASET_CASES.map((rc) => {
            const active = selectedCaseId === rc.id;
            const friendly = SIMPLE_CASE_TITLES[rc.id] ?? {
              title: rc.shortLabel,
              subtitle: rc.datasetTag,
            };
            return (
              <button
                key={rc.id}
                type="button"
                onClick={() => onSelectResearchCase(rc)}
                className={`text-left p-3.5 rounded-lg border transition-colors ${
                  active
                    ? 'bg-teal-50/80 border-teal-600 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50/70'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {friendly.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 truncate">
                  {friendly.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Progress indicator shown ONLY while checking */}
      {isRunning && (
        <div
          role="status"
          className="bg-teal-50 border border-teal-200 rounded-lg px-4 py-3 flex items-center gap-3 text-sm text-teal-900"
        >
          <Loader2 className="w-4 h-4 animate-spin text-teal-700 shrink-0" />
          <span>{runningLabels[pipelineStepIndex] ?? 'Checking eye photo...'}</span>
        </div>
      )}

      {/* Honest API Error Banner */}
      {apiError && (
        <div
          role="alert"
          className="bg-amber-50 border border-amber-300 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-1">
            <p className="text-sm font-semibold text-amber-950 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Live AI check could not complete</span>
            </p>
            <p className="text-xs text-amber-900">{apiError}</p>
          </div>
          {selectedCaseId !== 'custom' && (
            <button
              type="button"
              onClick={onRunBenchmarkFallback}
              className="px-3.5 py-2 text-xs font-medium text-amber-950 bg-white border border-amber-400 rounded-md hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
            >
              Show Saved Sample Result
            </button>
          )}
        </div>
      )}

      {/* Main 2-Column Easy View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Clean Eye Photo & Focus Toggle */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">2. Eye Photo</h2>
              <p className="text-xs text-slate-500">
                {result
                  ? `Photo clarity: ${localized?.translatedValues.quality ?? result.imageQuality.level}`
                  : 'Preparing photo...'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowHeatmap((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {showHeatmap ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showHeatmap ? 'Hide AI Focus' : 'Show AI Focus'}</span>
            </button>
          </div>

          {preparedImage ? (
            <FundusHeatmapCanvas
              imageSrc={preparedImage.displayDataUrl}
              regions={result?.gradCamRegions ?? preparedImage.saliencyRegions}
              showHeatmap={showHeatmap}
              heatmapOpacity={heatmapOpacity}
              altLabel={result?.caseTitle ?? 'Retinal fundus scan'}
              showCrosshairCoords={false}
            />
          ) : (
            <div className="w-full aspect-square bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-center text-xs text-slate-500">
              Loading eye photo...
            </div>
          )}

          {showHeatmap && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="heatmap-opacity" className="text-slate-600">
                  Highlight strength
                </label>
                <span className="font-mono tabular-nums text-slate-500">
                  {Math.round(heatmapOpacity * 100)}%
                </span>
              </div>
              <input
                id="heatmap-opacity"
                type="range"
                min={15}
                max={85}
                value={Math.round(heatmapOpacity * 100)}
                onChange={(e) => setHeatmapOpacity(Number(e.target.value) / 100)}
                className="w-full accent-teal-700"
              />
              <p className="text-xs leading-relaxed text-slate-500">
                {localized?.labels.xaiCaption ??
                  'Highlighted spots show where the AI looked in the photo. This is not a medical diagnosis.'}
              </p>
            </div>
          )}
        </div>

        {/* Right: Simple Result, Language Picker & Natural Human Voice */}
        <div className="lg:col-span-7 space-y-4">
          {!result && (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
              <p className="text-base font-semibold text-slate-900">
                Photo ready to check
              </p>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Click &ldquo;Check Eye Photo&rdquo; above to see the screening result and listen to it in your preferred language.
              </p>
            </div>
          )}

          {result && localized && (
            <section
              aria-label="Screening Result and Reliability Status"
              data-testid="screening-result-card"
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              {/* Language Selector + Natural Voice Bar */}
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-800">
                    3. Choose Language &amp; Listen
                  </span>
                  <button
                    type="button"
                    onClick={handleSpeakToggle}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      ttsState === 'playing'
                        ? 'bg-slate-900 text-white hover:bg-slate-800'
                        : 'bg-teal-700 text-white hover:bg-teal-800'
                    }`}
                  >
                    {ttsState === 'loading' ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : ttsState === 'playing' ? (
                      <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                    ) : (
                      <Volume2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {ttsState === 'loading'
                        ? 'Preparing voice...'
                        : ttsState === 'playing'
                          ? 'Stop Audio'
                          : `${localized.labels.listenButton} (${localized.languageName})`}
                    </span>
                  </button>
                </div>

                <div
                  role="group"
                  aria-label="Select display language"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const active = language === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => onSelectLanguage(lang.code)}
                        className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white text-teal-800 border-teal-600 shadow-sm'
                            : 'bg-white/60 text-slate-700 border-slate-200 hover:bg-white'
                        }`}
                      >
                        {lang.nativeName}
                      </button>
                    );
                  })}
                </div>

                {ttsError && (
                  <p role="alert" className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                    {ttsError}
                  </p>
                )}
              </div>

              {/* Outcome Banner */}
              <div
                className={`px-5 py-5 border-b flex items-start gap-3.5 ${
                  isUncertain
                    ? 'bg-amber-50/90 border-amber-200 text-amber-950'
                    : 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                }`}
              >
                {isUncertain ? (
                  <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1.5 min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
                    {localized.sectionHeader} · {localized.outcomeBadge}
                  </p>
                  <h3 className="text-xl font-bold text-slate-900 leading-snug">
                    {localized.headline}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                    {localized.bodyMessage}
                  </p>
                </div>
              </div>

              {/* Clear Next Step + Simple 3-Point Summary */}
              <div className="p-5 space-y-5">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    {localized.labels.nextStepHeading}
                  </h4>
                  <p className="text-sm sm:text-base font-medium text-slate-900">
                    {localized.nextStepAction}
                  </p>
                </div>

                {/* Simple Plain-Language Safety Checks */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg border border-slate-200">
                    <span className="text-xs text-slate-500 block">
                      {localized.labels.imageQuality}
                    </span>
                    <span
                      className={`mt-1 block text-sm font-semibold ${
                        result.imageQuality.level === 'Poor'
                          ? 'text-red-700'
                          : result.imageQuality.level === 'Borderline'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {localized.translatedValues.quality}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-200">
                    <span className="text-xs text-slate-500 block">
                      {localized.labels.predictionStability}
                    </span>
                    <span
                      className={`mt-1 block text-sm font-semibold ${
                        result.predictionStability.level === 'Low'
                          ? 'text-red-700'
                          : result.predictionStability.level === 'Moderate'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {localized.translatedValues.stability}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-200">
                    <span className="text-xs text-slate-500 block">
                      {localized.labels.explanationConsistency}
                    </span>
                    <span
                      className={`mt-1 block text-sm font-semibold ${
                        result.explanationConsistency.level === 'Low'
                          ? 'text-red-700'
                          : result.explanationConsistency.level === 'Moderate'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {localized.translatedValues.consistency}
                    </span>
                  </div>
                </div>

                {/* Collapsible Technical & Evaluator Details (Keeps main view uncluttered) */}
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-expanded={showTechnicalDetails}
                      onClick={() => setShowTechnicalDetails((v) => !v)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      {showTechnicalDetails ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                      <span>
                        {showTechnicalDetails
                          ? 'Hide Technical Metrics'
                          : 'Show Technical Metrics (For Evaluators)'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenStabilityLab}
                      className="text-xs font-medium text-teal-700 hover:text-teal-900 underline underline-offset-4 whitespace-nowrap"
                    >
                      Open Stability &amp; Grad-CAM Lab
                    </button>
                  </div>

                  {showTechnicalDetails && (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div>
                          <span className="text-slate-500 block">Raw AI Score</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {result.rawModelScore}% ({result.predictedClass})
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Max Perturbation Shift</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            ±{result.predictionStability.maxScoreDelta}%
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Grad-CAM Overlap</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {result.explanationConsistency.iouScore}% IoU
                          </span>
                        </div>
                        {preparedImage && (
                          <>
                            <div>
                              <span className="text-slate-500 block">Sharpness (Laplacian)</span>
                              <span className="font-mono tabular-nums font-semibold text-slate-900">
                                {preparedImage.qualityMetrics.sharpnessScore} / 100
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Mean Illumination</span>
                              <span className="font-mono tabular-nums font-semibold text-slate-900">
                                {preparedImage.qualityMetrics.brightnessMean} / 255
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500 block">Contrast Spread</span>
                              <span className="font-mono tabular-nums font-semibold text-slate-900">
                                {preparedImage.qualityMetrics.contrastStd} σ
                              </span>
                            </div>
                          </>
                        )}
                      </div>

                      {result.reliability.failureReasons.length > 0 && (
                        <div className="pt-2 border-t border-slate-200 text-red-900 space-y-1">
                          <span className="font-semibold block">Reliability Flags:</span>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {result.reliability.failureReasons.map((reason, idx) => (
                              <li key={idx}>{reason}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-slate-500">{localized.safetyNotice}</p>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
