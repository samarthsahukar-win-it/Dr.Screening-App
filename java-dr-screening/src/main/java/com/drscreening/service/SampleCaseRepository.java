package com.drscreening.service;

import com.drscreening.model.GradCamRegion;
import com.drscreening.model.SampleCase;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class SampleCaseRepository {

    private final List<SampleCase> cases = List.of(
        new SampleCase(
            "case-dr-01",
            "DR-01",
            "Sample 1: Healthy Eye",
            "Clear retinal photo",
            "Clear Fundus — No Apparent Signs",
            "Public Research Sample · Sharp Focus",
            "/static/samples/fundus_healthy_clear.jpg",
            false,
            "NO_APPARENT_SIGNS",
            14,
            List.of(
                "Optic disc margins appear well-defined with clear vascular branching.",
                "Macular region shows uniform pigmentation without obvious exudate clusters.",
                "Retinal illumination and vessel sharpness meet quality checks."
            ),
            List.of(
                new GradCamRegion(0.28, 0.51, 0.16, 0.84, "Optic disc and main vascular arcade"),
                new GradCamRegion(0.55, 0.49, 0.14, 0.62, "Central macular uniformity region")
            ),
            16, "NO_APPARENT_SIGNS", 0.01, -0.01,
            12, "NO_APPARENT_SIGNS", -0.01, 0.01,
            17, "NO_APPARENT_SIGNS", 0.02, 0.01
        ),
        new SampleCase(
            "case-dr-02",
            "DR-02",
            "Sample 2: Possible DR Signs",
            "Visible spots near macula",
            "Possible DR Screening Signs (Exudates & Micro-dots)",
            "Public Research Sample · Sharp Focus",
            "/static/samples/fundus_dr_signs.jpg",
            false,
            "POSSIBLE_DR_SIGNS",
            84,
            List.of(
                "Clustered bright yellow-white spots visible near the macular temporal ring.",
                "Multiple small dark red dot-like patterns scattered across temporal arcades.",
                "Focus and lighting are sufficient for stable feature attribution."
            ),
            List.of(
                new GradCamRegion(0.61, 0.48, 0.17, 0.94, "Peri-macular bright exudate cluster"),
                new GradCamRegion(0.76, 0.63, 0.13, 0.72, "Inferior-temporal dot-like pattern region")
            ),
            82, "POSSIBLE_DR_SIGNS", 0.01, 0.01,
            87, "POSSIBLE_DR_SIGNS", -0.01, -0.01,
            80, "POSSIBLE_DR_SIGNS", 0.02, 0.01
        ),
        new SampleCase(
            "case-dr-03",
            "DR-03",
            "Sample 3: Blurry / Dark Photo",
            "Shows when AI says Uncertain",
            "High-Confidence Yet Unreliable (Hazy / Poor Quality)",
            "PDF Section 6 Scenario · Degraded Capture",
            "/static/samples/fundus_dr_signs.jpg",
            true,
            "POSSIBLE_DR_SIGNS",
            87,
            List.of(
                "Severe illumination drop and blur obscure fine retinal vessels.",
                "Lower retinal field suffers heavy shadow vignetting.",
                "Raw model score (87%) shifts sharply under small image perturbations."
            ),
            List.of(
                new GradCamRegion(0.34, 0.72, 0.18, 0.81, "Unstable focus near lower shadow artifact"),
                new GradCamRegion(0.66, 0.34, 0.13, 0.56, "Scattered peripheral response")
            ),
            48, "NO_APPARENT_SIGNS", 0.24, -0.22,
            63, "POSSIBLE_DR_SIGNS", -0.18, 0.26,
            52, "NO_APPARENT_SIGNS", 0.15, -0.19
        ),
        new SampleCase(
            "case-dr-04",
            "DR-04",
            "Sample 4: Camera Glare",
            "Light glare confuses AI",
            "Borderline Lens Glare Artifact (Stability Failure)",
            "Public Research Sample · Optical Artifact",
            "/static/samples/fundus_borderline_artifact.jpg",
            false,
            "POSSIBLE_DR_SIGNS",
            71,
            List.of(
                "Bright crescent lens reflection artifact along the upper border.",
                "Faint scattered spots near mid-periphery produce ambiguous activation.",
                "Center-crop perturbation removes the glare arc and flips the prediction."
            ),
            List.of(
                new GradCamRegion(0.51, 0.16, 0.18, 0.89, "Attention drifted onto upper lens glare"),
                new GradCamRegion(0.52, 0.54, 0.13, 0.52, "Secondary central vascular region")
            ),
            76, "POSSIBLE_DR_SIGNS", 0.08, 0.11,
            67, "POSSIBLE_DR_SIGNS", -0.11, 0.14,
            42, "NO_APPARENT_SIGNS", 0.04, 0.34
        )
    );

    public List<SampleCase> findAll() {
        return cases;
    }

    public Optional<SampleCase> findById(String id) {
        return cases.stream().filter(c -> c.id().equals(id)).findFirst();
    }

    public SampleCase getDefaultCase() {
        return cases.get(1);
    }
}
