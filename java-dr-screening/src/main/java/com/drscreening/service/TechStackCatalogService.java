package com.drscreening.service;

import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Exposes an allowlisted catalog of the real Java 21 source files inside Dr.Screening
 * so faculty/reviewers can inspect the exact architecture and implementation directly in the UI.
 */
@Service
public class TechStackCatalogService {

    public record TechModule(
        String id,
        String name,
        String layer,
        String technology,
        String relativePath,
        String summary,
        String whyUsed
    ) {}

    private final List<TechModule> modules = List.of(
        new TechModule(
            "pom",
            "Maven Build (pom.xml)",
            "Build & Dependencies",
            "Apache Maven · Java 21",
            "pom.xml",
            "Declares Spring Boot 3.3.4, Thymeleaf, JavaFX 21, ONNX Runtime Java 1.19.2, and JUnit 5.",
            "Ensures one reproducible pure-Java build for both the web app and desktop GUI."
        ),
        new TechModule(
            "app",
            "DrScreeningApplication.java",
            "Core Runtime",
            "Spring Boot 3.3",
            "src/main/java/com/drscreening/DrScreeningApplication.java",
            "Main entry point launching the embedded Tomcat server on port 8080.",
            "Replaces external servers so the project starts cleanly with mvn spring-boot:run."
        ),
        new TechModule(
            "controller",
            "ScreeningController.java",
            "Web & REST Layer",
            "Spring MVC + Thymeleaf",
            "src/main/java/com/drscreening/controller/ScreeningController.java",
            "Serves all HTML pages (/, /stability, /website, /techstack) and REST endpoints (/api/health, /api/tts, /api/screen).",
            "Keeps routing, upload validation, and page rendering entirely in Java."
        ),
        new TechModule(
            "pipeline",
            "ScreeningPipelineService.java",
            "Orchestration",
            "Java 21 Service Layer",
            "src/main/java/com/drscreening/service/ScreeningPipelineService.java",
            "Coordinates quality checking, optional ONNX/Gemini inference, perturbations, heatmaps, and reliability gating.",
            "Cleanly separates screening workflow logic from web controllers."
        ),
        new TechModule(
            "quality",
            "ImageQualityAnalyzer.java",
            "Computer Vision (Pure JDK)",
            "BufferedImage & ConvolveOp",
            "src/main/java/com/drscreening/service/ImageQualityAnalyzer.java",
            "Computes Laplacian sharpness, illumination, contrast spread, retinal field coverage, and glare ratio.",
            "Rejects blurry or dark images before trusting any AI score — zero Python required."
        ),
        new TechModule(
            "stability",
            "StabilityAndXaiService.java",
            "Explainability & Testing",
            "Graphics2D & RadialGradientPaint",
            "src/main/java/com/drscreening/service/StabilityAndXaiService.java",
            "Runs brightness, contrast, and center-crop perturbations, computes IoU focus overlap, and renders Grad-CAM overlays.",
            "Verifies whether predictions and attention heatmaps stay stable under small shifts."
        ),
        new TechModule(
            "reliability",
            "ReliabilityMonitor.java",
            "Safety Gate",
            "Pure Java Domain Logic",
            "src/main/java/com/drscreening/service/ReliabilityMonitor.java",
            "Conservative rule gate that marks results UNCERTAIN_HUMAN_REVIEW whenever quality, stability, or XAI fails.",
            "Directly prevents high raw confidence scores (like 87%) from misleading users."
        ),
        new TechModule(
            "multilingual",
            "MultilingualService.java",
            "Accessibility Layer",
            "Java 21 Switch Expressions",
            "src/main/java/com/drscreening/service/MultilingualService.java",
            "Decouples structured machine outputs from friendly text & natural spoken scripts in 6 Indian languages.",
            "Supports English, Hindi, Kannada, Marathi, Tamil, and Bengali without leaking technical jargon."
        ),
        new TechModule(
            "onnx",
            "OnnxInferenceService.java",
            "Local AI Engine (Optional)",
            "ONNX Runtime Java",
            "src/main/java/com/drscreening/service/OnnxInferenceService.java",
            "Loads a trained diabetic retinopathy .onnx CNN inside the JVM when DR_ONNX_MODEL_PATH is configured.",
            "Lets teams deploy trained PyTorch/TensorFlow models natively inside Java."
        ),
        new TechModule(
            "gemini",
            "GeminiClientService.java",
            "Live Vision & Voice (Optional)",
            "Java 21 HttpClient + Jackson",
            "src/main/java/com/drscreening/service/GeminiClientService.java",
            "Calls Gemini REST APIs directly from Java for optional live photo checks and natural human-sounding TTS audio.",
            "Gives natural Indian-language speech output using standard JDK networking."
        ),
        new TechModule(
            "javafx",
            "DrScreeningFxApp.java",
            "Desktop GUI",
            "JavaFX 21",
            "src/main/java/com/drscreening/desktop/DrScreeningFxApp.java",
            "Native desktop application reusing the exact same Java analysis, heatmap, and multilingual services.",
            "Demonstrates dual web + desktop deployment from one Java codebase."
        ),
        new TechModule(
            "tests",
            "ReliabilityMonitorTest.java",
            "Unit Testing",
            "JUnit 5",
            "src/test/java/com/drscreening/ReliabilityMonitorTest.java",
            "Verifies safety gates, poor-quality rejection, DR-03 87% uncertainty behavior, sharpness analyzer, and scripts.",
            "Ensures core safety logic stays accurate across future edits."
        )
    );

    private final Map<String, TechModule> moduleMap = modules.stream()
        .collect(Collectors.toUnmodifiableMap(TechModule::id, m -> m));

    public List<TechModule> getAllModules() {
        return modules;
    }

    public TechModule getModule(String id) {
        if (id == null || id.isBlank()) {
            return modules.get(0);
        }
        return moduleMap.getOrDefault(id.trim(), modules.get(0));
    }

    public String readModuleSource(TechModule module) {
        List<Path> candidates = List.of(
            Path.of(module.relativePath()),
            Path.of("java-dr-screening").resolve(module.relativePath())
        );
        for (Path p : candidates) {
            if (Files.isRegularFile(p)) {
                try {
                    return Files.readString(p, StandardCharsets.UTF_8);
                } catch (IOException e) {
                    return "// Unable to read file: " + e.getMessage();
                }
            }
        }
        return "// Source file (" + module.relativePath() + ") is not on disk at runtime.\n"
            + "// Open this project folder in VS Code to view and edit the full file.";
    }
}
