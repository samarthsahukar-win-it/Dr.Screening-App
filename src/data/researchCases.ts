import type { ResearchDatasetCase } from '../core/types';

export const RESEARCH_DATASET_CASES: ResearchDatasetCase[] = [
  {
    id: 'case-dr-01',
    code: 'DR-01',
    title: 'Clear Fundus — No Apparent Signs',
    shortLabel: 'Clear Healthy Fundus',
    datasetTag: 'Public Research Sample · Sharp Focus',
    imageSrc: '/src/assets/images/fundus_healthy_clear_1796227534456.jpg',
    educationalFocus:
      'Demonstrates an acceptable screening display when image quality, perturbation stability, and Grad-CAM focus all remain consistent.',
    benchmarkResult: {
      caseId: 'case-dr-01',
      caseTitle: 'Clear Fundus — No Apparent Signs',
      sourceLabel: 'Public Research Sample · Sharp Focus',
      inferenceSource: 'research-benchmark',
      predictedClass: 'NO_APPARENT_SIGNS',
      rawModelScore: 14,
      visualObservations: [
        'Optic disc margins appear well-defined with clear vascular branching.',
        'Macular region shows uniform pigmentation without obvious exudate clusters.',
        'Retinal illumination and vessel edge sharpness meet quality thresholds.',
      ],
      predictionStability: {
        level: 'High',
        maxScoreDelta: 3.5,
        classFlipped: false,
        stabilityScore: 92,
      },
      explanationConsistency: {
        level: 'High',
        iouScore: 86,
      },
      reliability: {
        status: 'ACCEPTABLE_SCREENING_DISPLAY',
        failureReasons: [],
        summaryCode: 'SCREENING_NO_APPARENT_SIGNS',
      },
      gradCamRegions: [
        {
          x: 0.28,
          y: 0.51,
          radius: 0.16,
          weight: 0.84,
          note: 'Optic disc and main vascular arcade reference region',
        },
        {
          x: 0.55,
          y: 0.49,
          radius: 0.14,
          weight: 0.62,
          note: 'Central macular background uniformity check',
        },
      ],
      benchmarkQualityOverride: 'Good',
      benchmarkPerturbationScores: {
        brightness: { rawScore: 16, predictedClass: 'NO_APPARENT_SIGNS', shiftX: 0.01, shiftY: -0.01 },
        contrast: { rawScore: 12, predictedClass: 'NO_APPARENT_SIGNS', shiftX: -0.01, shiftY: 0.01 },
        crop: { rawScore: 17, predictedClass: 'NO_APPARENT_SIGNS', shiftX: 0.02, shiftY: 0.01 },
      },
    },
  },
  {
    id: 'case-dr-02',
    code: 'DR-02',
    title: 'Possible DR Screening Signs (Exudates & Micro-dots)',
    shortLabel: 'Possible DR Patterns',
    datasetTag: 'Public Research Sample · Sharp Focus',
    imageSrc: '/src/assets/images/fundus_dr_signs_1796227534972.jpg',
    educationalFocus:
      'Shows how Grad-CAM highlights visual patterns near the macula while explicitly framing the output as a screening indication rather than a diagnosis.',
    benchmarkResult: {
      caseId: 'case-dr-02',
      caseTitle: 'Possible DR Screening Signs (Exudates & Micro-dots)',
      sourceLabel: 'Public Research Sample · Sharp Focus',
      inferenceSource: 'research-benchmark',
      predictedClass: 'POSSIBLE_DR_SIGNS',
      rawModelScore: 84,
      visualObservations: [
        'Clustered bright yellow-white spots visible near the macular temporal ring.',
        'Multiple small dark red dot-like patterns scattered across temporal arcades.',
        'Image focus and illumination are sufficient for stable feature attribution.',
      ],
      predictionStability: {
        level: 'High',
        maxScoreDelta: 4.0,
        classFlipped: false,
        stabilityScore: 90,
      },
      explanationConsistency: {
        level: 'High',
        iouScore: 83,
      },
      reliability: {
        status: 'ACCEPTABLE_SCREENING_DISPLAY',
        failureReasons: [],
        summaryCode: 'SCREENING_POSSIBLE_SIGNS',
      },
      gradCamRegions: [
        {
          x: 0.61,
          y: 0.48,
          radius: 0.17,
          weight: 0.94,
          note: 'Peri-macular bright exudate cluster influencing model score',
        },
        {
          x: 0.76,
          y: 0.63,
          radius: 0.13,
          weight: 0.72,
          note: 'Inferior-temporal dot-like pattern region',
        },
      ],
      benchmarkQualityOverride: 'Good',
      benchmarkPerturbationScores: {
        brightness: { rawScore: 82, predictedClass: 'POSSIBLE_DR_SIGNS', shiftX: 0.01, shiftY: 0.01 },
        contrast: { rawScore: 87, predictedClass: 'POSSIBLE_DR_SIGNS', shiftX: -0.01, shiftY: -0.01 },
        crop: { rawScore: 80, predictedClass: 'POSSIBLE_DR_SIGNS', shiftX: 0.02, shiftY: 0.01 },
      },
    },
  },
  {
    id: 'case-dr-03',
    code: 'DR-03',
    title: 'High-Confidence Yet Unreliable (Hazy / Poor Quality)',
    shortLabel: 'High-Score Unreliable Case',
    datasetTag: 'PDF Section 6 Scenario · Degraded Capture',
    imageSrc: '/src/assets/images/fundus_dr_signs_1796227534972.jpg',
    applyDegradation: 'poor-quality-haze',
    educationalFocus:
      'Reproduces PDF Section 6: Raw score is 87%, yet poor quality, low stability, and inconsistent Grad-CAM trigger the mandatory UNCERTAIN RESULT state.',
    benchmarkResult: {
      caseId: 'case-dr-03',
      caseTitle: 'High-Confidence Yet Unreliable (Hazy / Poor Quality)',
      sourceLabel: 'PDF Section 6 Scenario · Degraded Capture',
      inferenceSource: 'research-benchmark',
      predictedClass: 'POSSIBLE_DR_SIGNS',
      rawModelScore: 87,
      visualObservations: [
        'Severe illumination drop and motion blur obscure fine retinal vessels.',
        'Lower retinal field suffers heavy shadow vignetting from camera misalignment.',
        'Model score (87%) fluctuates sharply when brightness/contrast are perturbed.',
      ],
      predictionStability: {
        level: 'Low',
        maxScoreDelta: 39,
        classFlipped: true,
        stabilityScore: 14,
      },
      explanationConsistency: {
        level: 'Low',
        iouScore: 21,
      },
      reliability: {
        status: 'UNCERTAIN_HUMAN_REVIEW',
        failureReasons: [
          'Image quality check failed (low sharpness and underexposed retinal field).',
          'Prediction stability is Low (score shifted by ±39% with class flip under small perturbations).',
          'Grad-CAM explanation consistency is Low (21% spatial overlap across perturbations).',
        ],
        summaryCode: 'UNCERTAIN_LOW_QUALITY',
      },
      gradCamRegions: [
        {
          x: 0.34,
          y: 0.72,
          radius: 0.18,
          weight: 0.81,
          note: 'Unstable attention near lower shadow artifact rather than true vessels',
        },
        {
          x: 0.66,
          y: 0.34,
          radius: 0.13,
          weight: 0.56,
          note: 'Scattered peripheral gradient response',
        },
      ],
      benchmarkQualityOverride: 'Poor',
      benchmarkPerturbationScores: {
        brightness: { rawScore: 48, predictedClass: 'NO_APPARENT_SIGNS', shiftX: 0.24, shiftY: -0.22 },
        contrast: { rawScore: 63, predictedClass: 'POSSIBLE_DR_SIGNS', shiftX: -0.18, shiftY: 0.26 },
        crop: { rawScore: 52, predictedClass: 'NO_APPARENT_SIGNS', shiftX: 0.15, shiftY: -0.19 },
      },
    },
  },
  {
    id: 'case-dr-04',
    code: 'DR-04',
    title: 'Borderline Lens Glare Artifact (Stability Failure)',
    shortLabel: 'Lens Glare Uncertainty',
    datasetTag: 'Public Research Sample · Optical Artifact',
    imageSrc: '/src/assets/images/fundus_borderline_artifact_1796227536895.jpg',
    educationalFocus:
      'Demonstrates why image quality alone is insufficient: despite acceptable central clarity, upper crescent glare causes unstable predictions and shifts Grad-CAM attention.',
    benchmarkResult: {
      caseId: 'case-dr-04',
      caseTitle: 'Borderline Lens Glare Artifact (Stability Failure)',
      sourceLabel: 'Public Research Sample · Optical Artifact',
      inferenceSource: 'research-benchmark',
      predictedClass: 'POSSIBLE_DR_SIGNS',
      rawModelScore: 71,
      visualObservations: [
        'Bright crescent lens reflection artifact present along the superior border.',
        'Faint scattered spots near mid-periphery produce ambiguous classifier activation.',
        'Center-crop perturbation removes the glare arc and drops the raw score sharply.',
      ],
      predictionStability: {
        level: 'Low',
        maxScoreDelta: 29,
        classFlipped: true,
        stabilityScore: 22,
      },
      explanationConsistency: {
        level: 'Low',
        iouScore: 31,
      },
      reliability: {
        status: 'UNCERTAIN_HUMAN_REVIEW',
        failureReasons: [
          'Prediction stability is Low (score shifted by ±29% with class flip when cropped).',
          'Grad-CAM explanation consistency is Low (31% overlap — attention latched onto lens glare).',
        ],
        summaryCode: 'UNCERTAIN_RELIABILITY_FAILED',
      },
      gradCamRegions: [
        {
          x: 0.51,
          y: 0.16,
          radius: 0.18,
          weight: 0.89,
          note: 'Attention drifted onto upper specular glare artifact',
        },
        {
          x: 0.52,
          y: 0.54,
          radius: 0.13,
          weight: 0.52,
          note: 'Secondary central vascular region',
        },
      ],
      benchmarkQualityOverride: 'Borderline',
      benchmarkPerturbationScores: {
        brightness: { rawScore: 76, predictedClass: 'POSSIBLE_DR_SIGNS', shiftX: 0.08, shiftY: 0.11 },
        contrast: { rawScore: 67, predictedClass: 'POSSIBLE_DR_SIGNS', shiftX: -0.11, shiftY: 0.14 },
        crop: { rawScore: 42, predictedClass: 'NO_APPARENT_SIGNS', shiftX: 0.04, shiftY: 0.34 },
      },
    },
  },
];
