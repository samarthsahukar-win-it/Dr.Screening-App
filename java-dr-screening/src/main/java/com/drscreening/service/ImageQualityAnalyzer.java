package com.drscreening.service;

import com.drscreening.model.ImageQualityMetrics;
import org.springframework.stereotype.Service;

import java.awt.*;
import java.awt.image.BufferedImage;
import java.awt.image.ConvolveOp;
import java.awt.image.Kernel;
import java.util.ArrayList;
import java.util.List;

/**
 * Pure Java retinal image quality analyzer using BufferedImage & Graphics2D.
 * Computes Laplacian sharpness, illumination, contrast spread, circular retinal coverage,
 * and specular glare ratio without requiring native OpenCV libraries.
 */
@Service
public class ImageQualityAnalyzer {

    public BufferedImage normalizeSize(BufferedImage source, int size) {
        BufferedImage out = new BufferedImage(size, size, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.setColor(Color.BLACK);
        g.fillRect(0, 0, size, size);
        g.drawImage(source, 0, 0, size, size, null);
        g.dispose();
        return out;
    }

    public BufferedImage applyPoorQualityHaze(BufferedImage source) {
        int size = source.getWidth();
        // Smooth blur kernel
        float[] blur = new float[25];
        for (int i = 0; i < 25; i++) {
            blur[i] = 1f / 25f;
        }
        BufferedImage blurred = new ConvolveOp(new Kernel(5, 5, blur), ConvolveOp.EDGE_NO_OP, null)
            .filter(source, null);

        BufferedImage out = new BufferedImage(size, size, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < size; y++) {
            double lowerFade = Math.max(0.0, (y - size * 0.45) / (size * 0.55));
            double shadowFactor = 1.0 - 0.82 * lowerFade;
            for (int x = 0; x < size; x++) {
                int rgb = blurred.getRGB(x, y);
                int r = (int) Math.min(255, ((rgb >> 16) & 0xFF) * 0.58 * shadowFactor + 16);
                int g = (int) Math.min(255, ((rgb >> 8) & 0xFF) * 0.56 * shadowFactor + 14);
                int b = (int) Math.min(255, (rgb & 0xFF) * 0.54 * shadowFactor + 12);
                out.setRGB(x, y, (r << 16) | (g << 8) | b);
            }
        }
        return out;
    }

    public ImageQualityMetrics analyze(BufferedImage image) {
        int w = image.getWidth();
        int h = image.getHeight();
        int total = w * h;
        double[] luma = new double[total];

        int activeCount = 0;
        double lumaSum = 0.0;
        int glareCount = 0;

        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int rgb = image.getRGB(x, y);
                int r = (rgb >> 16) & 0xFF;
                int g = (rgb >> 8) & 0xFF;
                int b = rgb & 0xFF;
                double lum = 0.299 * r + 0.587 * g + 0.114 * b;
                luma[y * w + x] = lum;

                if (r + g + b > 28) {
                    activeCount++;
                    lumaSum += lum;
                    if (lum > 228) {
                        glareCount++;
                    }
                }
            }
        }

        double coverage = total > 0 ? (double) activeCount / total : 0.0;
        double brightness = activeCount > 0 ? lumaSum / activeCount : 0.0;
        double glareRatio = activeCount > 0 ? (double) glareCount / activeCount : 0.0;

        double sqDiffSum = 0.0;
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int rgb = image.getRGB(x, y);
                int sum = ((rgb >> 16) & 0xFF) + ((rgb >> 8) & 0xFF) + (rgb & 0xFF);
                if (sum > 28) {
                    double diff = luma[y * w + x] - brightness;
                    sqDiffSum += diff * diff;
                }
            }
        }
        double contrastStd = activeCount > 0 ? Math.sqrt(sqDiffSum / activeCount) : 0.0;

        double lapSum = 0.0;
        double lapSqSum = 0.0;
        int lapCount = 0;
        for (int y = 1; y < h - 1; y++) {
            for (int x = 1; x < w - 1; x++) {
                int pos = y * w + x;
                int rgb = image.getRGB(x, y);
                int sum = ((rgb >> 16) & 0xFF) + ((rgb >> 8) & 0xFF) + (rgb & 0xFF);
                if (sum > 35) {
                    double lap = 4.0 * luma[pos] - luma[pos - 1] - luma[pos + 1]
                        - luma[pos - w] - luma[pos + w];
                    lapSum += lap;
                    lapSqSum += lap * lap;
                    lapCount++;
                }
            }
        }

        double lapMean = lapCount > 0 ? lapSum / lapCount : 0.0;
        double lapVariance = lapCount > 0 ? (lapSqSum / lapCount) - (lapMean * lapMean) : 0.0;
        int sharpnessScore = (int) Math.max(0, Math.min(100,
            Math.round((Math.sqrt(Math.max(0.0, lapVariance)) / 18.0) * 100.0)));

        return evaluateThresholds(
            sharpnessScore,
            round1(brightness),
            round1(contrastStd),
            round2(coverage),
            round3(glareRatio)
        );
    }

    public ImageQualityMetrics evaluateThresholds(
            int sharpnessScore,
            double brightnessMean,
            double contrastStd,
            double fundusCoverageRatio,
            double glareRatio) {

        List<String> issues = new ArrayList<>();
        if (sharpnessScore < 28) {
            issues.add("Low retinal sharpness / motion blur detected");
        }
        if (brightnessMean < 38.0) {
            issues.add("Underexposed fundus illumination");
        } else if (brightnessMean > 220.0) {
            issues.add("Overexposed retinal field");
        }
        if (contrastStd < 12.0) {
            issues.add("Low contrast spread across vascular structures");
        }
        if (fundusCoverageRatio < 0.35) {
            issues.add("Insufficient retinal field coverage");
        }
        if (glareRatio > 0.14) {
            issues.add("Strong optical glare artifact present");
        }

        String level = "Good";
        if (sharpnessScore < 28 || brightnessMean < 38.0 || brightnessMean > 220.0
                || contrastStd < 12.0 || fundusCoverageRatio < 0.35) {
            level = "Poor";
        } else if (sharpnessScore < 44 || brightnessMean < 58.0
                || contrastStd < 16.5 || glareRatio > 0.08) {
            level = "Borderline";
            if (issues.isEmpty()) {
                issues.add("Moderate image quality — slight peripheral glare or haze");
            }
        }

        return new ImageQualityMetrics(
            sharpnessScore,
            brightnessMean,
            contrastStd,
            fundusCoverageRatio,
            glareRatio,
            level,
            issues
        );
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private double round3(double v) {
        return Math.round(v * 1000.0) / 1000.0;
    }
}
