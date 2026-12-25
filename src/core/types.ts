export type ScreeningClass = 'NO_APPARENT_SIGNS' | 'POSSIBLE_DR_SIGNS';

export type QualityLevel = 'Good' | 'Borderline' | 'Poor';

export type ConsistencyLevel = 'High' | 'Moderate' | 'Low';

export type ReliabilityDecision =
  | 'ACCEPTABLE_SCREENING_DISPLAY'
  | 'UNCERTAIN_HUMAN_REVIEW';

export type SupportedLanguage = 'en' | 'hi' | 'kn' | 'mr' | 'ta' | 'bn';

export interface ImageQualityMetrics {
  sharpnessScore: number; // 0 - 100 Laplacian gradient energy
  brightnessMean: number; // 0 - 255 mean luma inside retinal disc
  contrastStd: number; // 0 - 128 luma std deviation inside retinal disc
  fundusCoverageRatio: number; // 0 - 1 active non-black circular pixels
  glareRatio: number; // 0 - 1 overexposed specular glare fraction
}

export interface QualityAssessment {
  level: QualityLevel;
  metrics: ImageQualityMetrics;
  issues: string[];
}

export interface GradCamRegion {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  radius: number; // normalized 0..0.45
  weight: number; // 0..1 saliency intensity
  note: string;
}

export interface PerturbationRun {
  id: 'brightness_shift' | 'contrast_shift' | 'center_crop';
  label: string;
  description: string;
  predictedClass: ScreeningClass;
  rawScore: number; // 0..100
  deltaFromBase: number;
  regions: GradCamRegion[];
  previewDataUrl?: string;
}

export interface StabilityAssessment {
  level: ConsistencyLevel;
  maxScoreDelta: number;
  classFlipped: boolean;
  stabilityScore: number; // 0..100
}

export interface ExplanationConsistencyAssessment {
  level: ConsistencyLevel;
  iouScore: number; // 0..100
}

export interface ReliabilityDecisionOutput {
  status: ReliabilityDecision;
  failureReasons: string[];
  summaryCode:
    | 'SCREENING_POSSIBLE_SIGNS'
    | 'SCREENING_NO_APPARENT_SIGNS'
    | 'UNCERTAIN_LOW_QUALITY'
    | 'UNCERTAIN_RELIABILITY_FAILED'
    | 'UNCERTAIN_BORDERLINE';
}

export interface ScreeningResult {
  caseId: string;
  caseTitle: string;
  sourceLabel: string;
  inferenceSource: 'gemini-vision' | 'research-benchmark';
  timestamp: string;
  predictedClass: ScreeningClass;
  rawModelScore: number; // 0..100 (explicitly NOT probability of disease)
  visualObservations: string[];
  imageQuality: QualityAssessment;
  predictionStability: StabilityAssessment;
  explanationConsistency: ExplanationConsistencyAssessment;
  reliability: ReliabilityDecisionOutput;
  gradCamRegions: GradCamRegion[];
  perturbations: PerturbationRun[];
}

export interface ResearchDatasetCase {
  id: string;
  code: string;
  title: string;
  shortLabel: string;
  datasetTag: string;
  imageSrc: string;
  applyDegradation?: 'poor-quality-haze';
  educationalFocus: string;
  benchmarkResult: Omit<ScreeningResult, 'timestamp' | 'imageQuality' | 'perturbations'> & {
    benchmarkQualityOverride?: QualityLevel;
    benchmarkPerturbationScores: {
      brightness: { rawScore: number; predictedClass: ScreeningClass; shiftX: number; shiftY: number };
      contrast: { rawScore: number; predictedClass: ScreeningClass; shiftX: number; shiftY: number };
      crop: { rawScore: number; predictedClass: ScreeningClass; shiftX: number; shiftY: number };
    };
  };
}
