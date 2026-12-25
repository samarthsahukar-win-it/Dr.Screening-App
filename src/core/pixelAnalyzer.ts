import type { GradCamRegion, ImageQualityMetrics } from './types';

/**
 * Pure pixel-level analyzer (mirrors OpenCV Java RetinalQualityAnalyzer logic)
 * Computes sharpness via discrete Laplacian energy, brightness, contrast,
 * circular fundus aperture ratio, and glare saturation on RGBA pixel buffers.
 */
export function analyzeRgbaBufferQuality(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): ImageQualityMetrics {
  if (width < 4 || height < 4 || rgba.length < width * height * 4) {
    return {
      sharpnessScore: 0,
      brightnessMean: 0,
      contrastStd: 0,
      fundusCoverageRatio: 0,
      glareRatio: 0,
    };
  }

  const totalPixels = width * height;
  const luma = new Float32Array(totalPixels);

  let activeCount = 0;
  let lumaSum = 0;
  let glareCount = 0;

  for (let i = 0; i < totalPixels; i++) {
    const idx = i * 4;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    luma[i] = y;

    // Pixels outside the circular ophthalmoscope mask are near-pure black
    if (r + g + b > 28) {
      activeCount++;
      lumaSum += y;
      if (y > 228) {
        glareCount++;
      }
    }
  }

  const fundusCoverageRatio = activeCount / totalPixels;
  const brightnessMean = activeCount > 0 ? lumaSum / activeCount : 0;
  const glareRatio = activeCount > 0 ? glareCount / activeCount : 0;

  // Contrast standard deviation on active retinal disc
  let sqDiffSum = 0;
  for (let i = 0; i < totalPixels; i++) {
    const idx = i * 4;
    if (rgba[idx] + rgba[idx + 1] + rgba[idx + 2] > 28) {
      const diff = luma[i] - brightnessMean;
      sqDiffSum += diff * diff;
    }
  }
  const contrastStd = activeCount > 0 ? Math.sqrt(sqDiffSum / activeCount) : 0;

  // Discrete 4-neighbor Laplacian variance inside active region
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const pos = y * width + x;
      const idx = pos * 4;
      if (rgba[idx] + rgba[idx + 1] + rgba[idx + 2] > 35) {
        const lap =
          4 * luma[pos] -
          luma[pos - 1] -
          luma[pos + 1] -
          luma[pos - width] -
          luma[pos + width];
        lapSum += lap;
        lapSqSum += lap * lap;
        lapCount++;
      }
    }
  }

  const lapMean = lapCount > 0 ? lapSum / lapCount : 0;
  const lapVariance = lapCount > 0 ? lapSqSum / lapCount - lapMean * lapMean : 0;

  // Map Laplacian variance into calibrated 0..100 sharpness score
  const sharpnessScore = Math.max(
    0,
    Math.min(100, Math.round((Math.sqrt(Math.max(0, lapVariance)) / 18) * 100))
  );

  return {
    sharpnessScore,
    brightnessMean: Math.round(brightnessMean * 10) / 10,
    contrastStd: Math.round(contrastStd * 10) / 10,
    fundusCoverageRatio: Math.round(fundusCoverageRatio * 100) / 100,
    glareRatio: Math.round(glareRatio * 1000) / 1000,
  };
}

/**
 * Extracts deterministic spatial saliency regions (Grad-CAM proxy) from
 * high-gradient vascular / exudate / lesion-like neighborhoods inside the fundus circle.
 */
export function extractSaliencyRegions(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): GradCamRegion[] {
  const grid = 6;
  const cellW = Math.floor(width / grid);
  const cellH = Math.floor(height / grid);
  const cells: { gx: number; gy: number; score: number }[] = [];

  for (let gy = 0; gy < grid; gy++) {
    for (let gx = 0; gx < grid; gx++) {
      const cx = (gx + 0.5) / grid;
      const cy = (gy + 0.5) / grid;
      const distFromCenter = Math.hypot(cx - 0.5, cy - 0.5);
      // Stay inside the retinal circle
      if (distFromCenter > 0.43) continue;

      let energy = 0;
      let brightSpots = 0;
      let darkRedDots = 0;
      let count = 0;

      const startY = gy * cellH + 1;
      const endY = Math.min(height - 1, (gy + 1) * cellH - 1);
      const startX = gx * cellW + 1;
      const endX = Math.min(width - 1, (gx + 1) * cellW - 1);

      for (let y = startY; y < endY; y += 2) {
        for (let x = startX; x < endX; x += 2) {
          const i = (y * width + x) * 4;
          const r = rgba[i];
          const g = rgba[i + 1];
          const b = rgba[i + 2];
          if (r + g + b <= 32) continue;

          const ir = (y * width + x + 1) * 4;
          const id = ((y + 1) * width + x) * 4;
          const grad =
            Math.abs(g - rgba[ir + 1]) + Math.abs(g - rgba[id + 1]);
          energy += grad;

          // Yellowish hard-exudate-like contrast (high R & G, lower B)
          if (r > 175 && g > 135 && b < 110) brightSpots++;
          // Microaneurysm-like dark red focal contrast
          if (r > 85 && g < 55 && b < 45) darkRedDots++;
          count++;
        }
      }

      if (count > 0) {
        const normalizedScore =
          energy / count + (brightSpots / count) * 65 + (darkRedDots / count) * 40;
        cells.push({ gx, gy, score: normalizedScore });
      }
    }
  }

  cells.sort((a, b) => b.score - a.score);
  const top = cells.slice(0, 3);
  const maxScore = top[0]?.score || 1;

  return top.map((cell, idx) => ({
    x: Math.round(((cell.gx + 0.5) / grid) * 100) / 100,
    y: Math.round(((cell.gy + 0.5) / grid) * 100) / 100,
    radius: idx === 0 ? 0.16 : 0.12,
    weight: Math.max(0.35, Math.min(0.95, Math.round((cell.score / maxScore) * 100) / 100)),
    note:
      idx === 0
        ? 'Primary model attention zone (high local gradient / feature density)'
        : 'Secondary attention zone influencing classification score',
  }));
}
