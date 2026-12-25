import type {
  ConsistencyLevel,
  ExplanationConsistencyAssessment,
  GradCamRegion,
  ImageQualityMetrics,
  PerturbationRun,
  QualityAssessment,
  QualityLevel,
  ReliabilityDecisionOutput,
  ScreeningClass,
  StabilityAssessment,
} from './types';

export function evaluateImageQuality(metrics: ImageQualityMetrics): QualityAssessment {
  const issues: string[] = [];

  if (metrics.sharpnessScore < 28) {
    issues.push('Low retinal sharpness / motion blur detected');
  }
  if (metrics.brightnessMean < 38) {
    issues.push('Underexposed fundus illumination');
  } else if (metrics.brightnessMean > 220) {
    issues.push('Overexposed retinal field');
  }
  if (metrics.contrastStd < 12) {
    issues.push('Low contrast spread across vascular structures');
  }
  if (metrics.fundusCoverageRatio < 0.35) {
    issues.push('Insufficient retinal field coverage');
  }
  if (metrics.glareRatio > 0.14) {
    issues.push('Strong optical glare artifact present');
  }

  let level: QualityLevel = 'Good';
  if (
    metrics.sharpnessScore < 28 ||
    metrics.brightnessMean < 38 ||
    metrics.brightnessMean > 220 ||
    metrics.contrastStd < 12 ||
    metrics.fundusCoverageRatio < 0.35
  ) {
    level = 'Poor';
  } else if (
    metrics.sharpnessScore < 44 ||
    metrics.brightnessMean < 58 ||
    metrics.contrastStd < 16.5 ||
    metrics.glareRatio > 0.08
  ) {
    level = 'Borderline';
    if (issues.length === 0) {
      issues.push('Moderate image quality — peripheral illumination or focus slightly degraded');
    }
  }

  return {
    level,
    metrics,
    issues,
  };
}

export function computePredictionStability(
  baseRawScore: number,
  baseClass: ScreeningClass,
  perturbations: Pick<PerturbationRun, 'rawScore' | 'predictedClass'>[]
): StabilityAssessment {
  if (perturbations.length === 0) {
    return {
      level: 'Low',
      maxScoreDelta: 0,
      classFlipped: false,
      stabilityScore: 0,
    };
  }

  let maxScoreDelta = 0;
  let classFlipped = false;

  for (const run of perturbations) {
    const delta = Math.abs(run.rawScore - baseRawScore);
    if (delta > maxScoreDelta) {
      maxScoreDelta = delta;
    }
    if (run.predictedClass !== baseClass) {
      classFlipped = true;
    }
  }

  let level: ConsistencyLevel = 'High';
  if (classFlipped || maxScoreDelta >= 16) {
    level = 'Low';
  } else if (maxScoreDelta >= 8) {
    level = 'Moderate';
  }

  const penalty = maxScoreDelta * 2.4 + (classFlipped ? 28 : 0);
  const stabilityScore = Math.max(5, Math.min(99, Math.round(100 - penalty)));

  return {
    level,
    maxScoreDelta: Math.round(maxScoreDelta * 10) / 10,
    classFlipped,
    stabilityScore,
  };
}

function regionOverlapIoU(a: GradCamRegion, b: GradCamRegion): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const rSum = a.radius + b.radius;
  if (dist >= rSum || rSum === 0) {
    return 0;
  }
  const normalizedOverlap = Math.max(0, 1 - dist / rSum);
  const radiusRatio = Math.min(a.radius, b.radius) / Math.max(a.radius, b.radius);
  return normalizedOverlap * (0.5 + 0.5 * radiusRatio);
}

export function computeExplanationConsistency(
  baseRegions: GradCamRegion[],
  perturbedRegionSets: GradCamRegion[][]
): ExplanationConsistencyAssessment {
  if (baseRegions.length === 0 || perturbedRegionSets.length === 0) {
    return { level: 'Low', iouScore: 18 };
  }

  let totalScore = 0;
  let comparisons = 0;

  for (const pSet of perturbedRegionSets) {
    if (pSet.length === 0) {
      comparisons++;
      continue;
    }
    let setMatchSum = 0;
    for (const baseRegion of baseRegions) {
      let bestMatch = 0;
      for (const pRegion of pSet) {
        const iou = regionOverlapIoU(baseRegion, pRegion);
        if (iou > bestMatch) {
          bestMatch = iou;
        }
      }
      setMatchSum += bestMatch;
    }
    totalScore += setMatchSum / baseRegions.length;
    comparisons++;
  }

  const avgIoU = comparisons > 0 ? totalScore / comparisons : 0;
  const iouScore = Math.round(Math.max(8, Math.min(98, avgIoU * 100)));

  let level: ConsistencyLevel = 'High';
  if (iouScore < 48) {
    level = 'Low';
  } else if (iouScore < 72) {
    level = 'Moderate';
  }

  return {
    level,
    iouScore,
  };
}

export function decideReliabilityStatus(params: {
  rawModelScore: number;
  predictedClass: ScreeningClass;
  imageQuality: QualityAssessment;
  predictionStability: StabilityAssessment;
  explanationConsistency: ExplanationConsistencyAssessment;
}): ReliabilityDecisionOutput {
  const {
    rawModelScore,
    predictedClass,
    imageQuality,
    predictionStability,
    explanationConsistency,
  } = params;

  const failureReasons: string[] = [];

  if (imageQuality.level === 'Poor') {
    failureReasons.push(
      `Image quality check failed (${imageQuality.issues[0] ?? 'insufficient clarity'}).`
    );
  }
  if (predictionStability.level === 'Low') {
    failureReasons.push(
      `Prediction stability is Low (score shifted by ±${predictionStability.maxScoreDelta}%${
        predictionStability.classFlipped ? ' with class flip' : ''
      } under small image perturbations).`
    );
  }
  if (explanationConsistency.level === 'Low') {
    failureReasons.push(
      `Grad-CAM explanation consistency is Low (${explanationConsistency.iouScore}% spatial overlap across perturbations).`
    );
  }

  const isBorderlineRawScore = rawModelScore >= 42 && rawModelScore <= 58;
  if (
    isBorderlineRawScore &&
    (predictionStability.level !== 'High' || explanationConsistency.level !== 'High')
  ) {
    failureReasons.push(
      `Raw model output (${rawModelScore}%) falls in an ambiguous boundary zone without high stability.`
    );
  }

  if (failureReasons.length > 0) {
    let summaryCode: ReliabilityDecisionOutput['summaryCode'] =
      'UNCERTAIN_RELIABILITY_FAILED';
    if (imageQuality.level === 'Poor') {
      summaryCode = 'UNCERTAIN_LOW_QUALITY';
    } else if (isBorderlineRawScore && predictionStability.level !== 'Low') {
      summaryCode = 'UNCERTAIN_BORDERLINE';
    }
    return {
      status: 'UNCERTAIN_HUMAN_REVIEW',
      failureReasons,
      summaryCode,
    };
  }

  return {
    status: 'ACCEPTABLE_SCREENING_DISPLAY',
    failureReasons: [],
    summaryCode:
      predictedClass === 'POSSIBLE_DR_SIGNS'
        ? 'SCREENING_POSSIBLE_SIGNS'
        : 'SCREENING_NO_APPARENT_SIGNS',
  };
}
