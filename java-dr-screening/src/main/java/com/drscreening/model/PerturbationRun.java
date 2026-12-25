package com.drscreening.model;

import java.util.List;

public record PerturbationRun(
    String id,
    String label,
    String description,
    String predictedClass,
    int rawScore,
    double deltaFromBase,
    boolean classFlipped,
    List<GradCamRegion> regions,
    String heatmapDataUrl
) {}
