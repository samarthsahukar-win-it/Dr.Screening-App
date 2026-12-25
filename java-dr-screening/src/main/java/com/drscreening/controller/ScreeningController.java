package com.drscreening.controller;

import com.drscreening.model.LocalizedView;
import com.drscreening.model.SampleCase;
import com.drscreening.model.ScreeningResult;
import com.drscreening.service.GeminiClientService;
import com.drscreening.service.MultilingualService;
import com.drscreening.service.SampleCaseRepository;
import com.drscreening.service.ScreeningPipelineService;
import com.drscreening.service.TechStackCatalogService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

/**
 * Spring MVC Controller serving both the Thymeleaf HTML pages
 * and JSON REST endpoints for Dr.Screening.
 */
@Controller
public class ScreeningController {

    private final SampleCaseRepository sampleRepository;
    private final ScreeningPipelineService pipelineService;
    private final MultilingualService multilingualService;
    private final GeminiClientService geminiService;
    private final TechStackCatalogService techStackCatalog;

    public ScreeningController(
            SampleCaseRepository sampleRepository,
            ScreeningPipelineService pipelineService,
            MultilingualService multilingualService,
            GeminiClientService geminiService,
            TechStackCatalogService techStackCatalog) {
        this.sampleRepository = sampleRepository;
        this.pipelineService = pipelineService;
        this.multilingualService = multilingualService;
        this.geminiService = geminiService;
        this.techStackCatalog = techStackCatalog;
    }

    @GetMapping("/")
    public String home(
            @RequestParam(name = "caseId", required = false) String caseId,
            @RequestParam(name = "lang", required = false, defaultValue = "en") String lang,
            Model model) {

        ScreeningResult result = (caseId == null || caseId.isBlank())
            ? pipelineService.getLastOrDefaultResult()
            : pipelineService.screenSample(caseId);

        populateScreeningModel(model, result, lang, null);
        model.addAttribute("activePage", "screen");
        return "index";
    }

    @PostMapping("/screen/upload")
    public String uploadPhoto(
            @RequestParam("file") MultipartFile file,
            @RequestParam(name = "lang", required = false, defaultValue = "en") String lang,
            Model model) {
        try {
            ScreeningResult result = pipelineService.screenUpload(file);
            populateScreeningModel(model, result, lang, null);
        } catch (Exception e) {
            ScreeningResult fallback = pipelineService.getLastOrDefaultResult();
            populateScreeningModel(model, fallback, lang, e.getMessage());
        }
        model.addAttribute("activePage", "screen");
        return "index";
    }

    @PostMapping("/screen/live")
    public String liveCheck(
            @RequestParam(name = "caseId", required = false) String caseId,
            @RequestParam(name = "lang", required = false, defaultValue = "en") String lang,
            Model model) {
        try {
            ScreeningResult result = pipelineService.runLiveCheckOnSample(caseId);
            populateScreeningModel(model, result, lang, null);
        } catch (Exception e) {
            ScreeningResult fallback = pipelineService.screenSample(caseId);
            populateScreeningModel(model, fallback, lang, e.getMessage());
        }
        model.addAttribute("activePage", "screen");
        return "index";
    }

    @GetMapping("/stability")
    public String stabilityLab(
            @RequestParam(name = "caseId", required = false) String caseId,
            Model model) {
        ScreeningResult result = (caseId == null || caseId.isBlank())
            ? pipelineService.getLastOrDefaultResult()
            : pipelineService.screenSample(caseId);

        model.addAttribute("activePage", "stability");
        model.addAttribute("result", result);
        model.addAttribute("samples", sampleRepository.findAll());
        model.addAttribute("techModules", techStackCatalog.getAllModules());
        return "stability";
    }

    @GetMapping("/website")
    public String projectWebsite(Model model) {
        model.addAttribute("activePage", "website");
        model.addAttribute("techModules", techStackCatalog.getAllModules());
        return "website";
    }

    @GetMapping("/techstack")
    public String techStack(
            @RequestParam(name = "id", required = false, defaultValue = "pom") String id,
            Model model) {
        TechStackCatalogService.TechModule selected = techStackCatalog.getModule(id);
        String sourceCode = techStackCatalog.readModuleSource(selected);

        model.addAttribute("activePage", "techstack");
        model.addAttribute("techModules", techStackCatalog.getAllModules());
        model.addAttribute("selectedModule", selected);
        model.addAttribute("sourceCode", sourceCode);
        return "techstack";
    }

    @GetMapping("/api/health")
    @ResponseBody
    public Map<String, Object> health() {
        return Map.of(
            "status", "ok",
            "runtime", "Java " + System.getProperty("java.version"),
            "framework", "Spring Boot 3 + Thymeleaf + JavaFX",
            "liveVisionConfigured", pipelineService.isLiveInferenceConfigured(),
            "onnxConfigured", pipelineService.isOnnxConfigured(),
            "naturalVoiceConfigured", pipelineService.isTtsConfigured()
        );
    }

    public record TtsRequest(String text, String languageName) {}

    @PostMapping("/api/tts")
    @ResponseBody
    public ResponseEntity<Map<String, Object>> synthesizeSpeech(@RequestBody TtsRequest req) {
        if (req == null || req.text() == null || req.text().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Text to speak is required."));
        }
        if (req.text().length() > 1500) {
            return ResponseEntity.badRequest().body(Map.of("error", "Text exceeds maximum spoken length."));
        }
        if (!geminiService.isConfigured()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "error", "Natural voice requires GEMINI_API_KEY in your environment. Using browser fallback if available."
            ));
        }
        try {
            GeminiClientService.TtsResult tts = geminiService.synthesizeSpeech(req.text(), req.languageName());
            return ResponseEntity.ok(Map.of(
                "audioBase64", tts.audioBase64(),
                "mimeType", tts.mimeType()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(Map.of(
                "error", "Voice synthesis failed: " + e.getMessage()
            ));
        }
    }

    @PostMapping("/api/screen")
    @ResponseBody
    public ResponseEntity<?> screenRest(@RequestParam("file") MultipartFile file) {
        try {
            return ResponseEntity.ok(pipelineService.screenUpload(file));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(Map.of("error", e.getMessage()));
        }
    }

    private void populateScreeningModel(Model model, ScreeningResult result, String lang, String errorMsg) {
        LocalizedView localized = multilingualService.localize(result, lang);
        List<SampleCase> samples = sampleRepository.findAll();

        model.addAttribute("result", result);
        model.addAttribute("localized", localized);
        model.addAttribute("selectedLang", localized.languageCode());
        model.addAttribute("languages", multilingualService.getSupportedLanguages());
        model.addAttribute("samples", samples);
        model.addAttribute("errorMessage", errorMsg);
        model.addAttribute("liveConfigured", pipelineService.isLiveInferenceConfigured());
        model.addAttribute("ttsConfigured", pipelineService.isTtsConfigured());
        model.addAttribute("techModules", techStackCatalog.getAllModules());
    }
}
