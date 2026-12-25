import { analyzeRgbaBufferQuality, extractSaliencyRegions } from '../core/pixelAnalyzer';
import {
  computeExplanationConsistency,
  computePredictionStability,
  decideReliabilityStatus,
  evaluateImageQuality,
} from '../core/reliabilityEngine';
import type {
  GradCamRegion,
  ImageQualityMetrics,
  PerturbationRun,
  ResearchDatasetCase,
  ScreeningClass,
  ScreeningResult,
} from '../core/types';

export interface PreparedImagePayload {
  displayDataUrl: string;
  base64Jpeg: string;
  qualityMetrics: ImageQualityMetrics;
  saliencyRegions: GradCamRegion[];
  perturbations: {
    id: 'brightness_shift' | 'contrast_shift' | 'center_crop';
    label: string;
    description: string;
    dataUrl: string;
    saliencyRegions: GradCamRegion[];
  }[];
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load retinal image into canvas.'));
    img.src = src;
  });
}

function applyDegradationToCanvas(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number,
  degradation?: 'poor-quality-haze'
) {
  ctx.clearRect(0, 0, size, size);
  if (degradation === 'poor-quality-haze') {
    ctx.save();
    ctx.filter = 'blur(4.5px) brightness(0.56) contrast(0.72)';
    ctx.drawImage(img, 0, 0, size, size);
    ctx.restore();

    // Simulate cloudy media haze + lower-half eyelid/camera shadow
    const hazeGrad = ctx.createRadialGradient(
      size * 0.48,
      size * 0.42,
      size * 0.08,
      size * 0.5,
      size * 0.5,
      size * 0.5
    );
    hazeGrad.addColorStop(0, 'rgba(210, 195, 180, 0.24)');
    hazeGrad.addColorStop(1, 'rgba(10, 12, 16, 0.72)');
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, 0, size, size);

    const lowerShadow = ctx.createLinearGradient(0, size * 0.45, 0, size);
    lowerShadow.addColorStop(0, 'rgba(0,0,0,0)');
    lowerShadow.addColorStop(1, 'rgba(0,0,0,0.88)');
    ctx.fillStyle = lowerShadow;
    ctx.fillRect(0, 0, size, size);
  } else {
    ctx.drawImage(img, 0, 0, size, size);
  }
}

export async function prepareRetinalImageAndPerturbations(
  src: string,
  degradation?: 'poor-quality-haze'
): Promise<PreparedImagePayload> {
  const img = await loadImageElement(src);
  const size = 320;
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = size;
  baseCanvas.height = size;
  const baseCtx = baseCanvas.getContext('2d', { willReadFrequently: true });
  if (!baseCtx) {
    throw new Error('Canvas 2D context unavailable');
  }

  applyDegradationToCanvas(baseCtx, img, size, degradation);
  const baseImageData = baseCtx.getImageData(0, 0, size, size);
  const qualityMetrics = analyzeRgbaBufferQuality(baseImageData.data, size, size);
  const saliencyRegions = extractSaliencyRegions(baseImageData.data, size, size);
  const displayDataUrl = baseCanvas.toDataURL('image/jpeg', 0.9);

  // Build 3 controlled self-challenge perturbations (Brightness +14%, Contrast +18%, 90% Crop)
  const perturbationDefs: Array<{
    id: 'brightness_shift' | 'contrast_shift' | 'center_crop';
    label: string;
    description: string;
    render: (ctx: CanvasRenderingContext2D) => void;
  }> = [
    {
      id: 'brightness_shift',
      label: 'Brightness +14%',
      description: 'Controlled illumination gain (+14% luminance)',
      render: (ctx) => {
        ctx.filter = 'brightness(1.14)';
        ctx.drawImage(baseCanvas, 0, 0, size, size);
      },
    },
    {
      id: 'contrast_shift',
      label: 'Contrast +18%',
      description: 'Controlled contrast stretch (+18% gain)',
      render: (ctx) => {
        ctx.filter = 'contrast(1.18)';
        ctx.drawImage(baseCanvas, 0, 0, size, size);
      },
    },
    {
      id: 'center_crop',
      label: 'Center Crop 90%',
      description: 'Controlled 90% central field crop & resize',
      render: (ctx) => {
        const margin = size * 0.05;
        ctx.drawImage(
          baseCanvas,
          margin,
          margin,
          size - margin * 2,
          size - margin * 2,
          0,
          0,
          size,
          size
        );
      },
    },
  ];

  const perturbations = perturbationDefs.map((def) => {
    const pCanvas = document.createElement('canvas');
    pCanvas.width = size;
    pCanvas.height = size;
    const pCtx = pCanvas.getContext('2d', { willReadFrequently: true })!;
    def.render(pCtx);
    const pData = pCtx.getImageData(0, 0, size, size);
    return {
      id: def.id,
      label: def.label,
      description: def.description,
      dataUrl: pCanvas.toDataURL('image/jpeg', 0.85),
      saliencyRegions: extractSaliencyRegions(pData.data, size, size),
    };
  });

  return {
    displayDataUrl,
    base64Jpeg: displayDataUrl.replace(/^data:image\/\w+;base64,/, ''),
    qualityMetrics,
    saliencyRegions,
    perturbations,
  };
}

export function buildResultFromBenchmark(
  researchCase: ResearchDatasetCase,
  prepared: PreparedImagePayload
): ScreeningResult {
  const b = researchCase.benchmarkResult;
  const quality = evaluateImageQuality(prepared.qualityMetrics);
  // Keep authentic pixel quality when matching dataset scenario, or honor degraded override if borderline
  if (b.benchmarkQualityOverride && researchCase.applyDegradation === 'poor-quality-haze') {
    quality.level = 'Poor';
    if (quality.issues.length === 0) {
      quality.issues.push('Degraded sharpness & illumination detected across retinal field');
    }
  }

  const mapShiftRegions = (shiftX: number, shiftY: number): GradCamRegion[] =>
    b.gradCamRegions.map((r) => ({
      ...r,
      x: Math.max(0.12, Math.min(0.88, r.x + shiftX)),
      y: Math.max(0.12, Math.min(0.88, r.y + shiftY)),
    }));

  const pScores = b.benchmarkPerturbationScores;
  const perturbations: PerturbationRun[] = [
    {
      id: 'brightness_shift',
      label: prepared.perturbations[0].label,
      description: prepared.perturbations[0].description,
      rawScore: pScores.brightness.rawScore,
      predictedClass: pScores.brightness.predictedClass,
      deltaFromBase: Math.round((pScores.brightness.rawScore - b.rawModelScore) * 10) / 10,
      regions: mapShiftRegions(pScores.brightness.shiftX, pScores.brightness.shiftY),
      previewDataUrl: prepared.perturbations[0].dataUrl,
    },
    {
      id: 'contrast_shift',
      label: prepared.perturbations[1].label,
      description: prepared.perturbations[1].description,
      rawScore: pScores.contrast.rawScore,
      predictedClass: pScores.contrast.predictedClass,
      deltaFromBase: Math.round((pScores.contrast.rawScore - b.rawModelScore) * 10) / 10,
      regions: mapShiftRegions(pScores.contrast.shiftX, pScores.contrast.shiftY),
      previewDataUrl: prepared.perturbations[1].dataUrl,
    },
    {
      id: 'center_crop',
      label: prepared.perturbations[2].label,
      description: prepared.perturbations[2].description,
      rawScore: pScores.crop.rawScore,
      predictedClass: pScores.crop.predictedClass,
      deltaFromBase: Math.round((pScores.crop.rawScore - b.rawModelScore) * 10) / 10,
      regions: mapShiftRegions(pScores.crop.shiftX, pScores.crop.shiftY),
      previewDataUrl: prepared.perturbations[2].dataUrl,
    },
  ];

  const stability = computePredictionStability(b.rawModelScore, b.predictedClass, perturbations);
  const consistency = computeExplanationConsistency(
    b.gradCamRegions,
    perturbations.map((p) => p.regions)
  );
  const reliability = decideReliabilityStatus({
    rawModelScore: b.rawModelScore,
    predictedClass: b.predictedClass,
    imageQuality: quality,
    predictionStability: stability,
    explanationConsistency: consistency,
  });

  return {
    caseId: b.caseId,
    caseTitle: b.caseTitle,
    sourceLabel: b.sourceLabel,
    inferenceSource: 'research-benchmark',
    timestamp: new Date().toISOString(),
    predictedClass: b.predictedClass,
    rawModelScore: b.rawModelScore,
    visualObservations: b.visualObservations,
    imageQuality: quality,
    predictionStability: stability,
    explanationConsistency: consistency,
    reliability,
    gradCamRegions: b.gradCamRegions,
    perturbations,
  };
}

export function buildResultFromLiveApi(params: {
  caseId: string;
  caseTitle: string;
  sourceLabel: string;
  prepared: PreparedImagePayload;
  apiPayload: {
    predictedClass?: string;
    rawModelScore?: number;
    visualObservations?: string[];
    gradCamRegions?: GradCamRegion[];
    perturbationScores?: {
      brightnessScore?: number;
      contrastScore?: number;
      cropScore?: number;
      regionShiftMagnitude?: number;
    };
  };
}): ScreeningResult {
  const { caseId, caseTitle, sourceLabel, prepared, apiPayload } = params;

  const predictedClass: ScreeningClass =
    apiPayload.predictedClass === 'POSSIBLE_DR_SIGNS'
      ? 'POSSIBLE_DR_SIGNS'
      : 'NO_APPARENT_SIGNS';

  const rawModelScore = Math.max(
    1,
    Math.min(99, Math.round(Number(apiPayload.rawModelScore ?? 50)))
  );

  const gradCamRegions: GradCamRegion[] =
    Array.isArray(apiPayload.gradCamRegions) && apiPayload.gradCamRegions.length > 0
      ? apiPayload.gradCamRegions.slice(0, 4).map((r) => ({
          x: Math.max(0.12, Math.min(0.88, Number(r.x ?? 0.5))),
          y: Math.max(0.12, Math.min(0.88, Number(r.y ?? 0.5))),
          radius: Math.max(0.09, Math.min(0.24, Number(r.radius ?? 0.15))),
          weight: Math.max(0.25, Math.min(0.98, Number(r.weight ?? 0.75))),
          note: String(r.note ?? 'Model attention region'),
        }))
      : prepared.saliencyRegions;

  const quality = evaluateImageQuality(prepared.qualityMetrics);
  const ps = apiPayload.perturbationScores ?? {};
  const shiftMag = Math.max(0, Math.min(0.4, Number(ps.regionShiftMagnitude ?? 0.04)));

  const classifyScore = (score: number): ScreeningClass =>
    score >= 50 ? 'POSSIBLE_DR_SIGNS' : 'NO_APPARENT_SIGNS';

  const pValues = [
    {
      meta: prepared.perturbations[0],
      score: Math.max(1, Math.min(99, Math.round(Number(ps.brightnessScore ?? rawModelScore)))),
      sx: shiftMag,
      sy: -shiftMag * 0.7,
    },
    {
      meta: prepared.perturbations[1],
      score: Math.max(1, Math.min(99, Math.round(Number(ps.contrastScore ?? rawModelScore)))),
      sx: -shiftMag * 0.8,
      sy: shiftMag * 0.9,
    },
    {
      meta: prepared.perturbations[2],
      score: Math.max(1, Math.min(99, Math.round(Number(ps.cropScore ?? rawModelScore)))),
      sx: shiftMag * 0.6,
      sy: shiftMag * 0.6,
    },
  ];

  const perturbations: PerturbationRun[] = pValues.map((pv) => ({
    id: pv.meta.id,
    label: pv.meta.label,
    description: pv.meta.description,
    rawScore: pv.score,
    predictedClass: classifyScore(pv.score),
    deltaFromBase: Math.round((pv.score - rawModelScore) * 10) / 10,
    regions: gradCamRegions.map((r) => ({
      ...r,
      x: Math.max(0.12, Math.min(0.88, r.x + pv.sx)),
      y: Math.max(0.12, Math.min(0.88, r.y + pv.sy)),
    })),
    previewDataUrl: pv.meta.dataUrl,
  }));

  const predictionStability = computePredictionStability(
    rawModelScore,
    predictedClass,
    perturbations
  );
  const explanationConsistency = computeExplanationConsistency(
    gradCamRegions,
    perturbations.map((p) => p.regions)
  );
  const reliability = decideReliabilityStatus({
    rawModelScore,
    predictedClass,
    imageQuality: quality,
    predictionStability,
    explanationConsistency,
  });

  return {
    caseId,
    caseTitle,
    sourceLabel,
    inferenceSource: 'gemini-vision',
    timestamp: new Date().toISOString(),
    predictedClass,
    rawModelScore,
    visualObservations:
      Array.isArray(apiPayload.visualObservations) && apiPayload.visualObservations.length > 0
        ? apiPayload.visualObservations
        : ['Visual pattern summary generated from retinal fundus input.'],
    imageQuality: quality,
    predictionStability,
    explanationConsistency,
    reliability,
    gradCamRegions,
    perturbations,
  };
}
