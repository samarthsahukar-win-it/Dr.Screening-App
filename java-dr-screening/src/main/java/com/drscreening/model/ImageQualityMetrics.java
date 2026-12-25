package com.drscreening.model;

import java.util.List;

public record ImageQualityMetrics(
    int sharpnessScore,
    double brightnessMean,
    double contrastStd,
    double fundusCoverageRatio,
    double glareRatio,
    String level,
    List<String> issues
) {}
