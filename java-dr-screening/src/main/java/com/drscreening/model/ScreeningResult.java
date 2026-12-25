package com.drscreening.model;

import java.util.List;

public record ScreeningResult(
    String caseId,
    String caseTitle,
    String sourceLabel,
    String inferenceSource,
    String predictedClass,
    int rawModelScore,
    List<String> visualObservations,
    ImageQualityMetrics imageQuality,
    String stabilityLevel,
    double maxScoreDelta,
    boolean classFlipped,
    String explanationConsistencyLevel,
    int iouScore,
    ReliabilityDecision reliability,
    List<GradCamRegion> gradCamRegions,
    List<PerturbationRun> perturbations,
    String baseImageDataUrl,
    String baseHeatmapDataUrl
) {}
