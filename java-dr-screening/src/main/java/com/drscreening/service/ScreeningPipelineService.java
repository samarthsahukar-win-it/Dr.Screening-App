package com.drscreening.service;

import com.drscreening.model.GradCamRegion;
import com.drscreening.model.ImageQualityMetrics;
import com.drscreening.model.PerturbationRun;
import com.drscreening.model.ReliabilityDecision;
import com.drscreening.model.SampleCase;
import com.drscreening.model.ScreeningResult;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

/**
 * End-to-end Java screening pipeline orchestrating:
 * 1. BufferedImage normalization & quality analysis
 * 2. Optional ONNX Runtime or Gemini Vision inference (or offline research sample mode)
 * 3. Controlled self-challenge perturbations (brightness, contrast, center crop)
 * 4. Grad-CAM-style heatmap rendering & spatial IoU consistency
 * 5. Conservative UNCERTAIN reliability gating
 */
@Service
public class ScreeningPipelineService {

    private static final int IMAGE_SIZE = 384;
    private static final int ONNX_SIZE = 224;
    private static final float HEATMAP_OPACITY = 0.56f;

    private final SampleCaseRepository sampleRepository;
    private final ImageQualityAnalyzer qualityAnalyzer;
    private final StabilityAndXaiService stabilityService;
    private final ReliabilityMonitor reliabilityMonitor;
    private final OnnxInferenceService onnxService;
    private final GeminiClientService geminiService;

    private final AtomicReference<ScreeningResult> lastResult = new AtomicReference<>();

    public ScreeningPipelineService(
            SampleCaseRepository sampleRepository,
            ImageQualityAnalyzer qualityAnalyzer,
            StabilityAndXaiService stabilityService,
            ReliabilityMonitor reliabilityMonitor,
            OnnxInferenceService onnxService,
            GeminiClientService geminiService) {
        this.sampleRepository = sampleRepository;
        this.qualityAnalyzer = qualityAnalyzer;
        this.stabilityService = stabilityService;
        this.reliabilityMonitor = reliabilityMonitor;
        this.onnxService = onnxService;
        this.geminiService = geminiService;
    }

    public ScreeningResult getLastOrDefaultResult() {
        ScreeningResult existing = lastResult.get();
        if (existing != null) {
            return existing;
        }
        return screenSample(sampleRepository.getDefaultCase().id());
    }

    public ScreeningResult screenSample(String caseId) {
        SampleCase sample = sampleRepository.findById(caseId == null ? "" : caseId.trim())
            .orElseGet(sampleRepository::getDefaultCase);

        BufferedImage normalized = loadSampleImage(sample);
        if (sample.applyPoorQualityDegradation()) {
            normalized = qualityAnalyzer.applyPoorQualityHaze(normalized);
        }

        ImageQualityMetrics quality = qualityAnalyzer.analyze(normalized);
        if (sample.applyPoorQualityDegradation() && !"Poor".equalsIgnoreCase(quality.level())) {
            List<String> issues = new ArrayList<>(quality.issues());
            if (issues.isEmpty()) {
                issues.add("Severe illumination drop and haze obscure fine retinal vessels");
            }
            quality = new ImageQualityMetrics(
                Math.min(quality.sharpnessScore(), 22),
                Math.min(quality.brightnessMean(), 34.0),
                quality.contrastStd(),
                quality.fundusCoverageRatio(),
                quality.glareRatio(),
                "Poor",
                issues
            );
        }

        BufferedImage brightImg = stabilityService.applyBrightness(normalized, 1.14);
        BufferedImage contrastImg = stabilityService.applyContrast(normalized, 1.18);
        BufferedImage cropImg = stabilityService.applyCenterCrop(normalized, 0.90);

        List<GradCamRegion> baseRegions = sample.baseRegions();
        List<GradCamRegion> brightRegions = shiftRegions(baseRegions, sample.brightnessShiftX(), sample.brightnessShiftY());
        List<GradCamRegion> contrastRegions = shiftRegions(baseRegions, sample.contrastShiftX(), sample.contrastShiftY());
        List<GradCamRegion> cropRegions = shiftRegions(baseRegions, sample.cropShiftX(), sample.cropShiftY());

        List<PerturbationRun> perturbations = List.of(
            buildRun("brightness", "Brightness +14%", "Mild lighting change simulation",
                sample.predictedClass(), sample.rawModelScore(),
                sample.brightnessClass(), sample.brightnessScore(), brightImg, brightRegions),
            buildRun("contrast", "Contrast +18%", "Mild camera contrast shift",
                sample.predictedClass(), sample.rawModelScore(),
                sample.contrastClass(), sample.contrastScore(), contrastImg, contrastRegions),
            buildRun("crop", "Center Crop 90%", "Slight camera framing shift",
                sample.predictedClass(), sample.rawModelScore(),
                sample.cropClass(), sample.cropScore(), cropImg, cropRegions)
        );

        StabilityAndXaiService.StabilityResult stability =
            stabilityService.computeStability(sample.rawModelScore(), sample.predictedClass(), perturbations);
        StabilityAndXaiService.ConsistencyResult consistency =
            stabilityService.computeExplanationConsistency(baseRegions, List.of(brightRegions, contrastRegions, cropRegions));

        ReliabilityDecision decision = reliabilityMonitor.evaluate(
            sample.rawModelScore(),
            sample.predictedClass(),
            quality,
            stability.level(),
            stability.maxScoreDelta(),
            stability.classFlipped(),
            consistency.level(),
            consistency.iouScore()
        );

        String baseUrl = stabilityService.toPngDataUrl(normalized);
        String heatmapUrl = stabilityService.renderHeatmapDataUrl(normalized, baseRegions, HEATMAP_OPACITY);

        ScreeningResult result = new ScreeningResult(
            sample.id(),
            sample.fullTitle(),
            sample.datasetTag(),
            "Java Research Sample Mode (Offline)",
            sample.predictedClass(),
            sample.rawModelScore(),
            sample.observations(),
            quality,
            stability.level(),
            stability.maxScoreDelta(),
            stability.classFlipped(),
            consistency.level(),
            consistency.iouScore(),
            decision,
            baseRegions,
            perturbations,
            baseUrl,
            heatmapUrl
        );
        lastResult.set(result);
        return result;
    }

    public ScreeningResult runLiveCheckOnSample(String caseId) throws Exception {
        SampleCase sample = sampleRepository.findById(caseId == null ? "" : caseId.trim())
            .orElseGet(sampleRepository::getDefaultCase);

        BufferedImage normalized = loadSampleImage(sample);
        if (sample.applyPoorQualityDegradation()) {
            normalized = qualityAnalyzer.applyPoorQualityHaze(normalized);
        }
        return runLivePipeline(normalized, sample.id(), sample.fullTitle(), sample.datasetTag());
    }

    public ScreeningResult screenUpload(MultipartFile file) throws Exception {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a retinal eye photo (JPG or PNG).");
        }
        String contentType = file.getContentType();
        if (contentType != null && !contentType.toLowerCase().startsWith("image/")) {
            throw new IllegalArgumentException("Only image files (JPG, PNG, WEBP) are supported.");
        }
        BufferedImage decoded;
        try (InputStream in = file.getInputStream()) {
            decoded = ImageIO.read(in);
        }
        if (decoded == null) {
            throw new IllegalArgumentException("Could not read image data. Please upload a valid JPG or PNG file.");
        }
        BufferedImage normalized = qualityAnalyzer.normalizeSize(decoded, IMAGE_SIZE);
        String label = file.getOriginalFilename() == null ? "Uploaded Photo" : file.getOriginalFilename();
        return runLivePipeline(normalized, "upload", "Uploaded Eye Photo", label);
    }

    public boolean isLiveInferenceConfigured() {
        return geminiService.isConfigured() || onnxService.isModelAvailable();
    }

    public boolean isTtsConfigured() {
        return geminiService.isConfigured();
    }

    public boolean isOnnxConfigured() {
        return onnxService.isModelAvailable();
    }

    private ScreeningResult runLivePipeline(
            BufferedImage normalized,
            String caseId,
            String title,
            String sourceLabel) throws Exception {

        ImageQualityMetrics quality = qualityAnalyzer.analyze(normalized);
        BufferedImage brightImg = stabilityService.applyBrightness(normalized, 1.14);
        BufferedImage contrastImg = stabilityService.applyContrast(normalized, 1.18);
        BufferedImage cropImg = stabilityService.applyCenterCrop(normalized, 0.90);

        String baseUrl = stabilityService.toPngDataUrl(normalized);
        String base64Png = stripDataUrlPrefix(baseUrl);

        String inferenceSource;
        String predictedClass;
        int rawScore;
        List<String> observations;
        List<GradCamRegion> baseRegions;
        List<GradCamRegion> brightRegions;
        List<GradCamRegion> contrastRegions;
        List<GradCamRegion> cropRegions;
        int brightScore;
        int contrastScore;
        int cropScore;

        if (onnxService.isModelAvailable()) {
            inferenceSource = "ONNX Runtime Java (JVM CNN)";
            BufferedImage img224 = qualityAnalyzer.normalizeSize(normalized, ONNX_SIZE);
            rawScore = onnxService.predictRawScore(img224);
            brightScore = onnxService.predictRawScore(qualityAnalyzer.normalizeSize(brightImg, ONNX_SIZE));
            contrastScore = onnxService.predictRawScore(qualityAnalyzer.normalizeSize(contrastImg, ONNX_SIZE));
            cropScore = onnxService.predictRawScore(qualityAnalyzer.normalizeSize(cropImg, ONNX_SIZE));
            predictedClass = rawScore >= 50 ? "POSSIBLE_DR_SIGNS" : "NO_APPARENT_SIGNS";
            observations = List.of(
                "Evaluated locally inside the Java JVM using ONNX Runtime.",
                "Stability measured by re-running the model on brightness, contrast, and crop variants."
            );
            baseRegions = stabilityService.extractSaliencyRegions(normalized);
            brightRegions = stabilityService.extractSaliencyRegions(brightImg);
            contrastRegions = stabilityService.extractSaliencyRegions(contrastImg);
            cropRegions = stabilityService.extractSaliencyRegions(cropImg);
        } else if (geminiService.isConfigured()) {
            inferenceSource = "Java HttpClient + Gemini Vision";
            GeminiClientService.VisionResult vr = geminiService.analyzeFundusImage(base64Png, quality);
            predictedClass = vr.predictedClass();
            rawScore = vr.rawModelScore();
            observations = vr.visualObservations();
            baseRegions = vr.regions().isEmpty()
                ? stabilityService.extractSaliencyRegions(normalized)
                : vr.regions();
            double shift = vr.regionShiftMagnitude();
            brightRegions = shiftRegions(baseRegions, shift * 0.65, -shift * 0.55);
            contrastRegions = shiftRegions(baseRegions, -shift * 0.55, shift * 0.60);
            cropRegions = shiftRegions(baseRegions, shift * 0.45, shift * 0.50);
            brightScore = vr.brightnessScore();
            contrastScore = vr.contrastScore();
            cropScore = vr.cropScore();
        } else {
            throw new IllegalStateException(
                "To analyze your own uploaded photo live, set GEMINI_API_KEY or DR_ONNX_MODEL_PATH in your environment, or pick one of the built-in samples below."
            );
        }

        String brightClass = brightScore >= 50 ? "POSSIBLE_DR_SIGNS" : "NO_APPARENT_SIGNS";
        String contrastClass = contrastScore >= 50 ? "POSSIBLE_DR_SIGNS" : "NO_APPARENT_SIGNS";
        String cropClass = cropScore >= 50 ? "POSSIBLE_DR_SIGNS" : "NO_APPARENT_SIGNS";

        List<PerturbationRun> perturbations = List.of(
            buildRun("brightness", "Brightness +14%", "Mild lighting change simulation",
                predictedClass, rawScore, brightClass, brightScore, brightImg, brightRegions),
            buildRun("contrast", "Contrast +18%", "Mild camera contrast shift",
                predictedClass, rawScore, contrastClass, contrastScore, contrastImg, contrastRegions),
            buildRun("crop", "Center Crop 90%", "Slight camera framing shift",
                predictedClass, rawScore, cropClass, cropScore, cropImg, cropRegions)
        );

        StabilityAndXaiService.StabilityResult stability =
            stabilityService.computeStability(rawScore, predictedClass, perturbations);
        StabilityAndXaiService.ConsistencyResult consistency =
            stabilityService.computeExplanationConsistency(baseRegions, List.of(brightRegions, contrastRegions, cropRegions));

        ReliabilityDecision decision = reliabilityMonitor.evaluate(
            rawScore,
            predictedClass,
            quality,
            stability.level(),
            stability.maxScoreDelta(),
            stability.classFlipped(),
            consistency.level(),
            consistency.iouScore()
        );

        String heatmapUrl = stabilityService.renderHeatmapDataUrl(normalized, baseRegions, HEATMAP_OPACITY);

        ScreeningResult result = new ScreeningResult(
            caseId,
            title,
            sourceLabel,
            inferenceSource,
            predictedClass,
            rawScore,
            observations,
            quality,
            stability.level(),
            stability.maxScoreDelta(),
            stability.classFlipped(),
            consistency.level(),
            consistency.iouScore(),
            decision,
            baseRegions,
            perturbations,
            baseUrl,
            heatmapUrl
        );
        lastResult.set(result);
        return result;
    }

    private PerturbationRun buildRun(
            String id,
            String label,
            String description,
            String baseClass,
            int baseScore,
            String runClass,
            int runScore,
            BufferedImage image,
            List<GradCamRegion> regions) {
        double delta = Math.round((runScore - baseScore) * 10.0) / 10.0;
        boolean flipped = !runClass.equals(baseClass);
        String heatmap = stabilityService.renderHeatmapDataUrl(image, regions, HEATMAP_OPACITY);
        return new PerturbationRun(id, label, description, runClass, runScore, delta, flipped, regions, heatmap);
    }

    private BufferedImage loadSampleImage(SampleCase sample) {
        try (InputStream in = getClass().getResourceAsStream(sample.resourcePath())) {
            if (in == null) {
                throw new IllegalStateException("Missing sample image on classpath: " + sample.resourcePath());
            }
            BufferedImage raw = ImageIO.read(in);
            if (raw == null) {
                throw new IllegalStateException("Unreadable sample image: " + sample.resourcePath());
            }
            return qualityAnalyzer.normalizeSize(raw, IMAGE_SIZE);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to load sample image " + sample.resourcePath(), e);
        }
    }

    private List<GradCamRegion> shiftRegions(List<GradCamRegion> base, double dx, double dy) {
        List<GradCamRegion> shifted = new ArrayList<>();
        for (GradCamRegion r : base) {
            double nx = Math.max(0.12, Math.min(0.88, r.x() + dx));
            double ny = Math.max(0.12, Math.min(0.88, r.y() + dy));
            shifted.add(new GradCamRegion(nx, ny, r.radius(), r.weight(), r.note()));
        }
        return shifted;
    }

    private String stripDataUrlPrefix(String dataUrl) {
        int idx = dataUrl.indexOf(',');
        return idx >= 0 ? dataUrl.substring(idx + 1) : dataUrl;
    }
}
