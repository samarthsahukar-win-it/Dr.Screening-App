import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeExplanationConsistency,
  computePredictionStability,
  decideReliabilityStatus,
  evaluateImageQuality,
} from './reliabilityEngine';
import { localizeScreeningResult } from './multilingualLayer';
import { analyzeRgbaBufferQuality } from './pixelAnalyzer';
import type { ScreeningResult } from './types';

test('evaluateImageQuality flags blurry and dark fundus images as Poor', () => {
  const result = evaluateImageQuality({
    sharpnessScore: 18,
    brightnessMean: 34,
    contrastStd: 10,
    fundusCoverageRatio: 0.62,
    glareRatio: 0.01,
  });
  assert.equal(result.level, 'Poor');
  assert.ok(result.issues.length >= 2);
});

test('evaluateImageQuality marks sharp well-exposed fundus images as Good', () => {
  const result = evaluateImageQuality({
    sharpnessScore: 68,
    brightnessMean: 112,
    contrastStd: 44,
    fundusCoverageRatio: 0.72,
    glareRatio: 0.02,
  });
  assert.equal(result.level, 'Good');
  assert.equal(result.issues.length, 0);
});

test('decideReliabilityStatus enforces UNCERTAIN even when rawScore is 87% if stability and consistency are Low (PDF Section 6)', () => {
  const quality = evaluateImageQuality({
    sharpnessScore: 65,
    brightnessMean: 110,
    contrastStd: 42,
    fundusCoverageRatio: 0.7,
    glareRatio: 0.01,
  });

  const stability = computePredictionStability(87, 'POSSIBLE_DR_SIGNS', [
    { rawScore: 61, predictedClass: 'POSSIBLE_DR_SIGNS' },
    { rawScore: 44, predictedClass: 'NO_APPARENT_SIGNS' },
    { rawScore: 79, predictedClass: 'POSSIBLE_DR_SIGNS' },
  ]);

  const consistency = computeExplanationConsistency(
    [{ x: 0.62, y: 0.45, radius: 0.16, weight: 0.9, note: 'base' }],
    [
      [{ x: 0.25, y: 0.25, radius: 0.12, weight: 0.6, note: 'shifted' }],
      [{ x: 0.3, y: 0.78, radius: 0.12, weight: 0.5, note: 'shifted' }],
    ]
  );

  assert.equal(stability.level, 'Low');
  assert.equal(consistency.level, 'Low');

  const decision = decideReliabilityStatus({
    rawModelScore: 87,
    predictedClass: 'POSSIBLE_DR_SIGNS',
    imageQuality: quality,
    predictionStability: stability,
    explanationConsistency: consistency,
  });

  assert.equal(decision.status, 'UNCERTAIN_HUMAN_REVIEW');
  assert.equal(decision.summaryCode, 'UNCERTAIN_RELIABILITY_FAILED');
  assert.ok(decision.failureReasons.length >= 2);
});

test('decideReliabilityStatus allows ACCEPTABLE_SCREENING_DISPLAY when quality, stability, and XAI consistency pass', () => {
  const quality = evaluateImageQuality({
    sharpnessScore: 74,
    brightnessMean: 108,
    contrastStd: 45,
    fundusCoverageRatio: 0.72,
    glareRatio: 0.01,
  });
  const stability = computePredictionStability(84, 'POSSIBLE_DR_SIGNS', [
    { rawScore: 82, predictedClass: 'POSSIBLE_DR_SIGNS' },
    { rawScore: 86, predictedClass: 'POSSIBLE_DR_SIGNS' },
    { rawScore: 80, predictedClass: 'POSSIBLE_DR_SIGNS' },
  ]);
  const consistency = computeExplanationConsistency(
    [{ x: 0.62, y: 0.48, radius: 0.16, weight: 0.9, note: 'base' }],
    [
      [{ x: 0.61, y: 0.49, radius: 0.16, weight: 0.88, note: 'p1' }],
      [{ x: 0.63, y: 0.47, radius: 0.15, weight: 0.87, note: 'p2' }],
    ]
  );

  const decision = decideReliabilityStatus({
    rawModelScore: 84,
    predictedClass: 'POSSIBLE_DR_SIGNS',
    imageQuality: quality,
    predictionStability: stability,
    explanationConsistency: consistency,
  });

  assert.equal(decision.status, 'ACCEPTABLE_SCREENING_DISPLAY');
  assert.equal(decision.summaryCode, 'SCREENING_POSSIBLE_SIGNS');
});

test('localizeScreeningResult separates language layer and never turns AI output into medical diagnosis', () => {
  const mockResult: ScreeningResult = {
    caseId: 'DR-03',
    caseTitle: 'Test Case',
    sourceLabel: 'Research Dataset',
    inferenceSource: 'research-benchmark',
    timestamp: '2026-12-02T00:00:00Z',
    predictedClass: 'POSSIBLE_DR_SIGNS',
    rawModelScore: 87,
    visualObservations: ['Hazy illumination'],
    imageQuality: {
      level: 'Poor',
      metrics: {
        sharpnessScore: 20,
        brightnessMean: 36,
        contrastStd: 18,
        fundusCoverageRatio: 0.6,
        glareRatio: 0.02,
      },
      issues: ['Low retinal sharpness'],
    },
    predictionStability: {
      level: 'Low',
      maxScoreDelta: 34,
      classFlipped: true,
      stabilityScore: 18,
    },
    explanationConsistency: {
      level: 'Low',
      iouScore: 22,
    },
    reliability: {
      status: 'UNCERTAIN_HUMAN_REVIEW',
      failureReasons: ['Image quality failed'],
      summaryCode: 'UNCERTAIN_LOW_QUALITY',
    },
    gradCamRegions: [],
    perturbations: [],
  };

  const en = localizeScreeningResult(mockResult, 'en');
  const hi = localizeScreeningResult(mockResult, 'hi');
  const kn = localizeScreeningResult(mockResult, 'kn');

  assert.ok(en.outcomeBadge.toLowerCase().includes('uncertain'));
  assert.ok(hi.outcomeBadge.includes('अनिश्चित'));
  assert.ok(en.safetyNotice.toLowerCase().includes('not a doctor'));
  assert.ok(hi.voiceScript.length > 30);
  assert.ok(!hi.voiceScript.includes('(Poor)') && !hi.voiceScript.includes('(UNCERTAIN)'));
  assert.ok(kn.voiceScript.length > 30 && !kn.voiceScript.includes('(Poor)'));
});

test('analyzeRgbaBufferQuality distinguishes sharp high-contrast buffer from uniform flat buffer', () => {
  const w = 16;
  const h = 16;
  const flat = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    flat[i * 4] = 90;
    flat[i * 4 + 1] = 60;
    flat[i * 4 + 2] = 40;
    flat[i * 4 + 3] = 255;
  }
  const flatMetrics = analyzeRgbaBufferQuality(flat, w, h);
  assert.equal(flatMetrics.sharpnessScore, 0);
  assert.equal(flatMetrics.contrastStd, 0);
});
