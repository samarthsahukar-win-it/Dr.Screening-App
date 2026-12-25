package com.drscreening.service;

import com.drscreening.model.GradCamRegion;
import com.drscreening.model.ImageQualityMetrics;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

/**
 * Pure Java 21 HttpClient adapter for optional live retinal vision analysis
 * and natural multilingual human-sounding voice generation (TTS).
 */
@Service
public class GeminiClientService {

    @Value("${gemini.api.key:}")
    private String apiKey;

    @Value("${gemini.vision.model:gemini-4-hydrogen}")
    private String visionModel;

    @Value("${gemini.tts.model:gemini-3.8-flash-lite-tts}")
    private String ttsModel;

    private final ObjectMapper mapper = new ObjectMapper();
    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(15))
        .build();

    public record VisionResult(
        String predictedClass,
        int rawModelScore,
        List<String> visualObservations,
        List<GradCamRegion> regions,
        int brightnessScore,
        int contrastScore,
        int cropScore,
        double regionShiftMagnitude
    ) {}

    public record TtsResult(String audioBase64, String mimeType) {}

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank() && !"your_gemini_api_key_here".equals(apiKey.trim());
    }

    public TtsResult synthesizeSpeech(String text, String englishLanguageName) throws Exception {
        if (!isConfigured()) {
            throw new IllegalStateException("Set GEMINI_API_KEY in your environment to enable natural voice audio.");
        }

        String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/"
            + ttsModel + ":generateContent?key=" + apiKey.trim();

        String style = "Warm, calm, caring community health worker speaking naturally and clearly in "
            + (englishLanguageName == null || englishLanguageName.isBlank() ? "English" : englishLanguageName)
            + " at an unhurried, easy-to-understand pace.";

        Map<String, Object> body = Map.of(
            "contents", List.of(Map.of(
                "role", "user",
                "parts", List.of(Map.of(
                    "text", text.trim(),
                    "speechMetadata", Map.of("style", style)
                ))
            )),
            "generationConfig", Map.of(
                "responseModalities", List.of("AUDIO"),
                "speechConfig", Map.of(
                    "voiceConfig", Map.of(
                        "prebuiltVoiceConfig", Map.of("voiceName", "Kore")
                    )
                )
            )
        );

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(endpoint))
            .timeout(Duration.ofSeconds(40))
            .header("Content-Type", "application/json")
            .header("User-Agent", "dr-screening-java")
            .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
            .build();

        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() >= 400) {
            throw new IllegalStateException("Voice service returned HTTP " + response.statusCode());
        }

        JsonNode root = mapper.readTree(response.body());
        JsonNode inline = root.path("candidates").path(0).path("content").path("parts").path(0).path("inlineData");
        String data = inline.path("data").asText("");
        if (data.isBlank()) {
            throw new IllegalStateException("No audio returned by voice service.");
        }
        String mime = inline.path("mimeType").asText("audio/wav");
        return new TtsResult(data, mime);
    }

    public VisionResult analyzeFundusImage(String base64Png, ImageQualityMetrics quality) throws Exception {
        if (!isConfigured()) {
            throw new IllegalStateException("Set GEMINI_API_KEY in your environment for live AI image checks.");
        }

        String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/"
            + visionModel + ":generateContent?key=" + apiKey.trim();

        String prompt = "Educational computer-vision prototype inspecting a retinal fundus photo for diabetic retinopathy screening patterns. "
            + "Never diagnose a patient. Return strict JSON with keys: "
            + "predictedClass ('NO_APPARENT_SIGNS' or 'POSSIBLE_DR_SIGNS'), rawModelScore (1-99), "
            + "visualObservations (array of 2-3 plain visual observations), "
            + "gradCamRegions (array of {x,y,radius,weight,note} normalized 0.15..0.85), "
            + "brightnessScore (1-99), contrastScore (1-99), cropScore (1-99), regionShiftMagnitude (0.0-0.4). "
            + "Measured quality: sharpness=" + quality.sharpnessScore()
            + ", brightness=" + quality.brightnessMean()
            + ", contrast=" + quality.contrastStd() + ".";

        Map<String, Object> body = Map.of(
            "contents", List.of(Map.of(
                "parts", List.of(
                    Map.of("inlineData", Map.of("mimeType", "image/png", "data", base64Png)),
                    Map.of("text", prompt)
                )
            )),
            "generationConfig", Map.of("responseMimeType", "application/json")
        );

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(endpoint))
            .timeout(Duration.ofSeconds(45))
            .header("Content-Type", "application/json")
            .header("User-Agent", "dr-screening-java")
            .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
            .build();

        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() >= 400) {
            throw new IllegalStateException("AI vision service returned HTTP " + response.statusCode());
        }

        JsonNode root = mapper.readTree(response.body());
        String jsonText = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("{}");
        JsonNode parsed = mapper.readTree(jsonText);

        String pred = "POSSIBLE_DR_SIGNS".equals(parsed.path("predictedClass").asText())
            ? "POSSIBLE_DR_SIGNS" : "NO_APPARENT_SIGNS";
        int rawScore = clampScore(parsed.path("rawModelScore").asInt(50));

        List<String> obs = new ArrayList<>();
        if (parsed.path("visualObservations").isArray()) {
            for (JsonNode n : parsed.path("visualObservations")) {
                obs.add(n.asText());
            }
        }
        if (obs.isEmpty()) {
            obs.add("Visual screening summary generated from retinal scan.");
        }

        List<GradCamRegion> regions = new ArrayList<>();
        if (parsed.path("gradCamRegions").isArray()) {
            for (JsonNode r : parsed.path("gradCamRegions")) {
                regions.add(new GradCamRegion(
                    clampRange(r.path("x").asDouble(0.5), 0.12, 0.88),
                    clampRange(r.path("y").asDouble(0.5), 0.12, 0.88),
                    clampRange(r.path("radius").asDouble(0.15), 0.10, 0.24),
                    clampRange(r.path("weight").asDouble(0.75), 0.30, 0.96),
                    r.path("note").asText("Model attention region")
                ));
            }
        }

        return new VisionResult(
            pred,
            rawScore,
            obs,
            regions,
            clampScore(parsed.path("brightnessScore").asInt(rawScore)),
            clampScore(parsed.path("contrastScore").asInt(rawScore)),
            clampScore(parsed.path("cropScore").asInt(rawScore)),
            clampRange(parsed.path("regionShiftMagnitude").asDouble(0.03), 0.0, 0.42)
        );
    }

    private int clampScore(int s) {
        return Math.max(1, Math.min(99, s));
    }

    private double clampRange(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}
