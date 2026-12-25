package com.drscreening;

import com.drscreening.model.ImageQualityMetrics;
import com.drscreening.model.LocalizedView;
import com.drscreening.model.ReliabilityDecision;
import com.drscreening.model.ScreeningResult;
import com.drscreening.service.ImageQualityAnalyzer;
import com.drscreening.service.MultilingualService;
import com.drscreening.service.ReliabilityMonitor;
import org.junit.jupiter.api.Test;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ReliabilityMonitorTest {

    private final ReliabilityMonitor monitor = new ReliabilityMonitor();
    private final ImageQualityAnalyzer analyzer = new ImageQualityAnalyzer();
    private final MultilingualService multilingual = new MultilingualService();

    @Test
    void poorQualityTriggersUncertainEvenWithHighScore() {
        ImageQualityMetrics poor = analyzer.evaluateThresholds(18, 30.0, 10.0, 0.28, 0.20);
        assertEquals("Poor", poor.level());

        ReliabilityDecision decision = monitor.evaluate(
            87, "POSSIBLE_DR_SIGNS", poor, "Low", 35.0, true, "Low", 24
        );
        assertTrue(decision.isUncertain());
        assertEquals("UNCERTAIN_LOW_QUALITY", decision.summaryCode());
        assertFalse(decision.failureReasons().isEmpty());
    }

    @Test
    void highScoreWithLowStabilityAndLowXaiTriggersUncertain() {
        ImageQualityMetrics good = analyzer.evaluateThresholds(68, 118.0, 26.0, 0.72, 0.02);
        ReliabilityDecision decision = monitor.evaluate(
            87, "POSSIBLE_DR_SIGNS", good, "Low", 22.0, true, "Low", 32
        );
        assertTrue(decision.isUncertain());
        assertEquals("UNCERTAIN_RELIABILITY_FAILED", decision.summaryCode());
    }

    @Test
    void goodQualityWithHighStabilityAllowsScreeningDisplay() {
        ImageQualityMetrics good = analyzer.evaluateThresholds(72, 122.0, 28.0, 0.74, 0.01);
        ReliabilityDecision decision = monitor.evaluate(
            84, "POSSIBLE_DR_SIGNS", good, "High", 4.0, false, "High", 86
        );
        assertFalse(decision.isUncertain());
        assertEquals("ACCEPTABLE_SCREENING_DISPLAY", decision.status());
        assertEquals("SCREENING_POSSIBLE_SIGNS", decision.summaryCode());
    }

    @Test
    void analyzerDistinguishesFlatImageFromSharpPattern() {
        BufferedImage flat = new BufferedImage(128, 128, BufferedImage.TYPE_INT_RGB);
        Graphics2D fg = flat.createGraphics();
        fg.setColor(new Color(80, 60, 50));
        fg.fillRect(0, 0, 128, 128);
        fg.dispose();

        BufferedImage sharp = new BufferedImage(128, 128, BufferedImage.TYPE_INT_RGB);
        Graphics2D sg = sharp.createGraphics();
        sg.setColor(new Color(140, 70, 45));
        sg.fillRect(0, 0, 128, 128);
        sg.setColor(Color.WHITE);
        for (int i = 8; i < 128; i += 12) {
            sg.fillRect(i, 8, 3, 112);
        }
        sg.dispose();

        ImageQualityMetrics flatMetrics = analyzer.analyze(flat);
        ImageQualityMetrics sharpMetrics = analyzer.analyze(sharp);
        assertTrue(sharpMetrics.sharpnessScore() > flatMetrics.sharpnessScore());
    }

    @Test
    void nonEnglishVoiceScriptsStayNaturalWithoutEnglishTags() {
        ImageQualityMetrics poor = analyzer.evaluateThresholds(15, 25.0, 9.0, 0.30, 0.2);
        ReliabilityDecision decision = new ReliabilityDecision(
            "UNCERTAIN_HUMAN_REVIEW", "UNCERTAIN_LOW_QUALITY", List.of("Low sharpness")
        );
        ScreeningResult sample = new ScreeningResult(
            "case-dr-03", "Test", "Test", "Test", "POSSIBLE_DR_SIGNS", 87,
            List.of(), poor, "Low", 28.0, true, "Low", 22, decision,
            List.of(), List.of(), "", ""
        );

        for (String lang : List.of("hi", "kn", "mr", "ta", "bn")) {
            LocalizedView view = multilingual.localize(sample, lang);
            assertNotNull(view.voiceScript());
            assertFalse(view.voiceScript().isBlank());
            assertFalse(view.voiceScript().contains("(Poor)"));
            assertFalse(view.voiceScript().contains("UNCERTAIN_"));
        }
    }
}
