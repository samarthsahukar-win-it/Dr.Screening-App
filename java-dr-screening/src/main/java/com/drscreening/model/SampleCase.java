package com.drscreening.model;

import java.util.List;

public record SampleCase(
    String id,
    String code,
    String shortTitle,
    String subtitle,
    String fullTitle,
    String datasetTag,
    String resourcePath,
    boolean applyPoorQualityDegradation,
    String predictedClass,
    int rawModelScore,
    List<String> observations,
    List<GradCamRegion> baseRegions,
    int brightnessScore,
    String brightnessClass,
    double brightnessShiftX,
    double brightnessShiftY,
    int contrastScore,
    String contrastClass,
    double contrastShiftX,
    double contrastShiftY,
    int cropScore,
    String cropClass,
    double cropShiftX,
    double cropShiftY
) {}
