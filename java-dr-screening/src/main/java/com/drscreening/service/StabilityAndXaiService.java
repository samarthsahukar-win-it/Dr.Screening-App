package com.drscreening.service;

import com.drscreening.model.GradCamRegion;
import com.drscreening.model.PerturbationRun;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.*;
import java.util.List;

/**
 * Generates controlled self-challenge perturbations (brightness, contrast, center crop),
 * renders Grad-CAM-style heatmap overlays, and computes stability & spatial IoU consistency.
 */
@Service
public class StabilityAndXaiService {

    public record StabilityResult(String level, double maxScoreDelta, boolean classFlipped) {}

    public record ConsistencyResult(String level, int iouScore) {}

    public BufferedImage applyBrightness(BufferedImage source, double factor) {
        int w = source.getWidth();
        int h = source.getHeight();
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int rgb = source.getRGB(x, y);
                int r = clamp((int) (((rgb >> 16) & 0xFF) * factor));
                int g = clamp((int) (((rgb >> 8) & 0xFF) * factor));
                int b = clamp((int) ((rgb & 0xFF) * factor));
                out.setRGB(x, y, (r << 16) | (g << 8) | b);
            }
        }
        return out;
    }

    public BufferedImage applyContrast(BufferedImage source, double alpha) {
        int w = source.getWidth();
        int h = source.getHeight();
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int rgb = source.getRGB(x, y);
                int r = clamp((int) (alpha * (((rgb >> 16) & 0xFF) - 128) + 128));
                int g = clamp((int) (alpha * (((rgb >> 8) & 0xFF) - 128) + 128));
                int b = clamp((int) (alpha * ((rgb & 0xFF) - 128) + 128));
                out.setRGB(x, y, (r << 16) | (g << 8) | b);
            }
        }
        return out;
    }

    public BufferedImage applyCenterCrop(BufferedImage source, double keepRatio) {
        int w = source.getWidth();
        int h = source.getHeight();
        int newW = (int) (w * keepRatio);
        int newH = (int) (h * keepRatio);
        int x = (w - newW) / 2;
        int y = (h - newH) / 2;
        BufferedImage cropped = source.getSubimage(x, y, newW, newH);
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(cropped, 0, 0, w, h, null);
        g.dispose();
        return out;
    }

    public List<GradCamRegion> extractSaliencyRegions(BufferedImage image) {
        int w = image.getWidth();
        int h = image.getHeight();
        int grid = 6;
        int cellW = Math.max(1, w / grid);
        int cellH = Math.max(1, h / grid);

        List<double[]> cells = new ArrayList<>();
        for (int gy = 0; gy < grid; gy++) {
            for (int gx = 0; gx < grid; gx++) {
                double cx = (gx + 0.5) / grid;
                double cy = (gy + 0.5) / grid;
                if (Math.hypot(cx - 0.5, cy - 0.5) > 0.43) continue;

                double energy = 0.0;
                int brightSpots = 0;
                int darkDots = 0;
                int count = 0;

                int endY = Math.min(h - 1, (gy + 1) * cellH - 1);
                int endX = Math.min(w - 1, (gx + 1) * cellW - 1);
                for (int y = gy * cellH + 1; y < endY; y += 2) {
                    for (int x = gx * cellW + 1; x < endX; x += 2) {
                        int rgb = image.getRGB(x, y);
                        int r = (rgb >> 16) & 0xFF;
                        int g = (rgb >> 8) & 0xFF;
                        int b = rgb & 0xFF;
                        if (r + g + b <= 32) continue;

                        int gRight = (image.getRGB(x + 1, y) >> 8) & 0xFF;
                        int gDown = (image.getRGB(x, y + 1) >> 8) & 0xFF;
                        energy += Math.abs(g - gRight) + Math.abs(g - gDown);
                        if (r > 175 && g > 135 && b < 110) brightSpots++;
                        if (r > 85 && g < 55 && b < 45) darkDots++;
                        count++;
                    }
                }
                if (count > 0) {
                    double score = (energy / count)
                        + (brightSpots * 65.0 / count)
                        + (darkDots * 40.0 / count);
                    cells.add(new double[]{cx, cy, score});
                }
            }
        }

        cells.sort((a, b) -> Double.compare(b[2], a[2]));
        List<GradCamRegion> regions = new ArrayList<>();
        double maxScore = cells.isEmpty() ? 1.0 : Math.max(0.01, cells.get(0)[2]);

        for (int i = 0; i < Math.min(3, cells.size()); i++) {
            double[] c = cells.get(i);
            double weight = Math.max(0.35, Math.min(0.95, c[2] / maxScore));
            regions.add(new GradCamRegion(
                round2(c[0]),
                round2(c[1]),
                i == 0 ? 0.16 : 0.12,
                round2(weight),
                i == 0 ? "Primary model attention zone" : "Secondary model attention zone"
            ));
        }
        return regions;
    }

    public StabilityResult computeStability(
            int baseScore,
            String baseClass,
            List<PerturbationRun> perturbations) {
        if (perturbations.isEmpty()) {
            return new StabilityResult("Low", 0.0, false);
        }
        double maxDelta = 0.0;
        boolean flipped = false;
        for (PerturbationRun run : perturbations) {
            double delta = Math.abs(run.rawScore() - baseScore);
            if (delta > maxDelta) maxDelta = delta;
            if (!run.predictedClass().equals(baseClass)) flipped = true;
        }
        String level = "High";
        if (flipped || maxDelta >= 16.0) {
            level = "Low";
        } else if (maxDelta >= 8.0) {
            level = "Moderate";
        }
        return new StabilityResult(level, round1(maxDelta), flipped);
    }

    public ConsistencyResult computeExplanationConsistency(
            List<GradCamRegion> baseRegions,
            List<List<GradCamRegion>> perturbedSets) {
        if (baseRegions.isEmpty() || perturbedSets.isEmpty()) {
            return new ConsistencyResult("Low", 18);
        }
        double total = 0.0;
        for (List<GradCamRegion> pSet : perturbedSets) {
            if (pSet.isEmpty()) continue;
            double matchSum = 0.0;
            for (GradCamRegion base : baseRegions) {
                double best = 0.0;
                for (GradCamRegion p : pSet) {
                    double iou = regionOverlapIoU(base, p);
                    if (iou > best) best = iou;
                }
                matchSum += best;
            }
            total += matchSum / baseRegions.size();
        }
        int iouPct = (int) Math.max(8, Math.min(98, Math.round((total / perturbedSets.size()) * 100.0)));
        String level = iouPct < 48 ? "Low" : (iouPct < 72 ? "Moderate" : "High");
        return new ConsistencyResult(level, iouPct);
    }

    private double regionOverlapIoU(GradCamRegion a, GradCamRegion b) {
        double dist = Math.hypot(a.x() - b.x(), a.y() - b.y());
        double rSum = a.radius() + b.radius();
        if (dist >= rSum || rSum == 0.0) return 0.0;
        double overlap = Math.max(0.0, 1.0 - (dist / rSum));
        double ratio = Math.min(a.radius(), b.radius()) / Math.max(a.radius(), b.radius());
        return overlap * (0.5 + 0.5 * ratio);
    }

    public String renderHeatmapDataUrl(BufferedImage base, List<GradCamRegion> regions, float opacity) {
        int size = base.getWidth();
        BufferedImage combined = new BufferedImage(size, size, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = combined.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.drawImage(base, 0, 0, null);

        if (regions != null && !regions.isEmpty() && opacity > 0f) {
            BufferedImage overlay = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
            Graphics2D og = overlay.createGraphics();
            og.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            for (GradCamRegion r : regions) {
                float cx = (float) (r.x() * size);
                float cy = (float) (r.y() * size);
                float radius = (float) Math.max(24.0, r.radius() * size * 1.45);
                int alpha = (int) Math.min(240, Math.round(r.weight() * 230));
                RadialGradientPaint paint = new RadialGradientPaint(
                    cx, cy, radius,
                    new float[]{0.0f, 0.38f, 0.72f, 1.0f},
                    new Color[]{
                        new Color(220, 38, 38, alpha),
                        new Color(245, 158, 11, (int) (alpha * 0.85)),
                        new Color(16, 185, 129, (int) (alpha * 0.45)),
                        new Color(37, 99, 235, 0)
                    }
                );
                og.setPaint(paint);
                og.fillOval((int) (cx - radius), (int) (cy - radius), (int) (radius * 2), (int) (radius * 2));
            }
            og.dispose();

            g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, Math.min(0.85f, opacity)));
            g.drawImage(overlay, 0, 0, null);

            // Highlight dashed circle around peak focal zone
            GradCamRegion peak = regions.get(0);
            g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, 0.6f));
            g.setColor(Color.WHITE);
            g.setStroke(new BasicStroke(1.5f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND,
                1f, new float[]{5f, 5f}, 0f));
            int pr = (int) (peak.radius() * size);
            g.drawOval((int) (peak.x() * size - pr), (int) (peak.y() * size - pr), pr * 2, pr * 2);
        }

        g.dispose();
        return toPngDataUrl(combined);
    }

    public String toPngDataUrl(BufferedImage img) {
        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ImageIO.write(img, "png", baos);
            return "data:image/png;base64," + Base64.getEncoder().encodeToString(baos.toByteArray());
        } catch (IOException e) {
            return "";
        }
    }

    private int clamp(int v) {
        return Math.max(0, Math.min(255, v));
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
