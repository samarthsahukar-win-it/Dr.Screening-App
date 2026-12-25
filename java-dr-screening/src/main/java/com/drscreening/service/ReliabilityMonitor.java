package com.drscreening.service;

import com.drscreening.model.ImageQualityMetrics;
import com.drscreening.model.ReliabilityDecision;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

/**
 * Conservative Uncertainty & Reliability Monitor.
 * Core Principle: High model confidence (e.g., 87%) is NEVER proof of correctness.
 * Whenever quality, stability, or XAI consistency fails, the system outputs UNCERTAIN.
 */
@Service
public class ReliabilityMonitor {

    public ReliabilityDecision evaluate(
            int rawModelScore,
            String predictedClass,
            ImageQualityMetrics quality,
            String stabilityLevel,
            double maxScoreDelta,
            boolean classFlipped,
            String explanationConsistencyLevel,
            int iouScore) {

        List<String> reasons = new ArrayList<>();

        if ("Poor".equalsIgnoreCase(quality.level())) {
            String detail = quality.issues().isEmpty()
                ? "insufficient clarity"
                : quality.issues().get(0);
            reasons.add("Image quality check failed (" + detail + ").");
        }
        if ("Low".equalsIgnoreCase(stabilityLevel)) {
            reasons.add("Prediction stability is Low (score shifted by ±" + maxScoreDelta + "%"
                + (classFlipped ? " with class flip" : "") + " under small perturbations).");
        }
        if ("Low".equalsIgnoreCase(explanationConsistencyLevel)) {
            reasons.add("Explanation focus consistency is Low (" + iouScore + "% spatial overlap).");
        }

        boolean borderline = rawModelScore >= 42 && rawModelScore <= 58;
        if (borderline && (!"High".equalsIgnoreCase(stabilityLevel)
                || !"High".equalsIgnoreCase(explanationConsistencyLevel))) {
            reasons.add("Raw model score (" + rawModelScore + "%) is borderline without high stability.");
        }

        if (!reasons.isEmpty()) {
            String code = "UNCERTAIN_RELIABILITY_FAILED";
            if ("Poor".equalsIgnoreCase(quality.level())) {
                code = "UNCERTAIN_LOW_QUALITY";
            } else if (borderline && !"Low".equalsIgnoreCase(stabilityLevel)) {
                code = "UNCERTAIN_BORDERLINE";
            }
            return new ReliabilityDecision("UNCERTAIN_HUMAN_REVIEW", code, reasons);
        }

        String okCode = "POSSIBLE_DR_SIGNS".equals(predictedClass)
            ? "SCREENING_POSSIBLE_SIGNS"
            : "SCREENING_NO_APPARENT_SIGNS";
        return new ReliabilityDecision("ACCEPTABLE_SCREENING_DISPLAY", okCode, List.of());
    }
}
