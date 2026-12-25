package com.drscreening.model;

import java.util.List;

public record ReliabilityDecision(
    String status,
    String summaryCode,
    List<String> failureReasons
) {
    public boolean isUncertain() {
        return "UNCERTAIN_HUMAN_REVIEW".equals(status);
    }
}
