import { useCallback, useEffect, useState } from 'react';
import { ProjectWebsiteView } from './components/ProjectWebsiteView';
import { ScreeningWorkspace } from './components/ScreeningWorkspace';
import { Sidebar, type ActiveView } from './components/Sidebar';
import { StabilityXaiLab } from './components/StabilityXaiLab';
import { TechStackExplorer } from './components/TechStackExplorer';
import { TopBar } from './components/TopBar';
import type {
  ResearchDatasetCase,
  ScreeningResult,
  SupportedLanguage,
} from './core/types';
import { JAVA_PROJECT_README, JAVA_TECH_STACK } from './data/javaTechStack';
import { RESEARCH_DATASET_CASES } from './data/researchCases';
import {
  buildResultFromBenchmark,
  buildResultFromLiveApi,
  prepareRetinalImageAndPerturbations,
  type PreparedImagePayload,
} from './utils/canvasPipeline';
import { buildZipBlob } from './utils/zipBuilder';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('screening');
  const [selectedTechId, setSelectedTechId] = useState<string>(JAVA_TECH_STACK[0].id);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedCaseId, setSelectedCaseId] = useState<string | 'custom'>(
    RESEARCH_DATASET_CASES[1].id // Start on Case DR-02 so workspace is immediately rich
  );
  const [customImageName, setCustomImageName] = useState<string | null>(null);
  const [customImageMime, setCustomImageMime] = useState<string>('image/jpeg');
  const [preparedImage, setPreparedImage] = useState<PreparedImagePayload | null>(null);
  const [result, setResult] = useState<ScreeningResult | null>(null);

  const [isRunning, setIsRunning] = useState(false);
  const [pipelineStepIndex, setPipelineStepIndex] = useState(0);
  const [apiError, setApiError] = useState<string | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>('en');

  const loadResearchCase = useCallback(async (rc: ResearchDatasetCase) => {
    setSelectedCaseId(rc.id);
    setCustomImageName(null);
    setApiError(null);
    try {
      const prepared = await prepareRetinalImageAndPerturbations(
        rc.imageSrc,
        rc.applyDegradation
      );
      setPreparedImage(prepared);
      const benchmark = buildResultFromBenchmark(rc, prepared);
      setResult(benchmark);
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to prepare retinal dataset image.'
      );
    }
  }, []);

  // Initialize Case DR-02 on first mount
  useEffect(() => {
    void loadResearchCase(RESEARCH_DATASET_CASES[1]);
  }, [loadResearchCase]);

  const executeLivePipeline = useCallback(
    async (
      prepared: PreparedImagePayload,
      meta: { caseId: string; caseTitle: string; sourceLabel: string; mimeType: string }
    ) => {
      setIsRunning(true);
      setApiError(null);
      setPipelineStepIndex(0);

      const stepTimer = window.setInterval(() => {
        setPipelineStepIndex((prev) => (prev < 4 ? prev + 1 : prev));
      }, 320);

      try {
        const response = await fetch('/api/screen', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: prepared.base64Jpeg,
            mimeType: meta.mimeType,
            qualityMetrics: prepared.qualityMetrics,
            perturbedImages: prepared.perturbations.map((p) => ({
              id: p.id,
              dataUrl: p.dataUrl,
            })),
          }),
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload?.error || `Server returned HTTP ${response.status}`);
        }

        setPipelineStepIndex(5);
        const liveResult = buildResultFromLiveApi({
          caseId: meta.caseId,
          caseTitle: meta.caseTitle,
          sourceLabel: meta.sourceLabel,
          prepared,
          apiPayload: payload,
        });
        setResult(liveResult);
      } catch (err) {
        setApiError(
          err instanceof Error
            ? err.message
            : 'Unable to reach Dr.Screening AI inference endpoint.'
        );
      } finally {
        window.clearInterval(stepTimer);
        setIsRunning(false);
      }
    },
    []
  );

  const handleRunLiveScreening = () => {
    if (!preparedImage) return;
    if (selectedCaseId === 'custom') {
      void executeLivePipeline(preparedImage, {
        caseId: 'CUSTOM-UPLOAD',
        caseTitle: customImageName ?? 'Uploaded Retinal Image',
        sourceLabel: 'User Uploaded Retinal Photograph',
        mimeType: customImageMime,
      });
      return;
    }

    const activeCase =
      RESEARCH_DATASET_CASES.find((c) => c.id === selectedCaseId) ??
      RESEARCH_DATASET_CASES[1];
    void executeLivePipeline(preparedImage, {
      caseId: activeCase.code,
      caseTitle: activeCase.title,
      sourceLabel: activeCase.datasetTag,
      mimeType: 'image/jpeg',
    });
  };

  const handleRunBenchmarkFallback = () => {
    if (!preparedImage || selectedCaseId === 'custom') return;
    const activeCase = RESEARCH_DATASET_CASES.find((c) => c.id === selectedCaseId);
    if (!activeCase) return;
    setApiError(null);
    setResult(buildResultFromBenchmark(activeCase, preparedImage));
  };

  const handleUploadCustomFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setSelectedCaseId('custom');
      setCustomImageName(file.name);
      setCustomImageMime(file.type || 'image/jpeg');
      setResult(null);
      setApiError(null);

      try {
        const prepared = await prepareRetinalImageAndPerturbations(dataUrl);
        setPreparedImage(prepared);
        await executeLivePipeline(prepared, {
          caseId: 'CUSTOM-UPLOAD',
          caseTitle: file.name,
          sourceLabel: 'User Uploaded Retinal Photograph',
          mimeType: file.type || 'image/jpeg',
        });
      } catch (err) {
        setApiError(
          err instanceof Error ? err.message : 'Failed to process uploaded image.'
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadJavaZip = () => {
    const entries = [
      { path: 'dr-screening-java/README.md', content: JAVA_PROJECT_README },
      ...JAVA_TECH_STACK.map((item) => ({
        path: `dr-screening-java/${item.filePath}`,
        content: item.code,
      })),
    ];
    const zipBlob = buildZipBlob(entries);
    const url = URL.createObjectURL(zipBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'dr-screening-java-project.zip';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        selectedTechId={selectedTechId}
        onSelectView={setActiveView}
        onSelectTech={setSelectedTechId}
        onDownloadJavaZip={handleDownloadJavaZip}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          onSelectView={setActiveView}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onPrimaryAction={
            activeView === 'screening'
              ? handleDownloadJavaZip
              : () => setActiveView('screening')
          }
          primaryActionLabel={
            activeView === 'screening' ? 'Download Java ZIP' : 'Open Screening App'
          }
        />

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeView === 'screening' && (
            <ScreeningWorkspace
              selectedCaseId={selectedCaseId}
              customImageName={customImageName}
              preparedImage={preparedImage}
              result={result}
              isRunning={isRunning}
              pipelineStepIndex={pipelineStepIndex}
              apiError={apiError}
              language={language}
              onSelectLanguage={setLanguage}
              onSelectResearchCase={loadResearchCase}
              onUploadCustomFile={handleUploadCustomFile}
              onRunLiveScreening={handleRunLiveScreening}
              onRunBenchmarkFallback={handleRunBenchmarkFallback}
              onOpenStabilityLab={() => setActiveView('stability')}
            />
          )}

          {activeView === 'stability' && (
            <StabilityXaiLab
              baseImageUrl={preparedImage?.displayDataUrl ?? null}
              result={result}
              onReturnToScreening={() => setActiveView('screening')}
            />
          )}

          {activeView === 'website' && (
            <ProjectWebsiteView
              onLaunchScreeningApp={() => setActiveView('screening')}
              onInspectTechStack={(techId) => {
                if (techId) setSelectedTechId(techId);
                setActiveView('techstack');
              }}
            />
          )}

          {activeView === 'techstack' && (
            <TechStackExplorer
              selectedTechId={selectedTechId}
              onSelectTech={setSelectedTechId}
              onDownloadJavaZip={handleDownloadJavaZip}
            />
          )}
        </main>
      </div>
    </div>
  );
}
