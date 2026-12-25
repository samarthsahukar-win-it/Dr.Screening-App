export interface JavaTechStackItem {
  id: string;
  name: string;
  shortLabel: string;
  layer: 'Frontend UI' | 'Backend API' | 'AI Inference' | 'Vision & XAI' | 'Language & Safety' | 'Build & Config';
  artifactName: string;
  filePath: string;
  pipelineStage: string;
  officialUrl?: string;
  summary: string;
  whyChosen: string;
  keyClasses: string[];
  code: string;
}

export const JAVA_TECH_STACK: JavaTechStackItem[] = [
  {
    id: 'javafx-ui',
    name: 'Java 21 + JavaFX Desktop',
    shortLabel: 'JavaFX Desktop UI',
    layer: 'Frontend UI',
    artifactName: 'org.openjfx:javafx-controls:21.0.2',
    filePath: 'src/main/java/com/drscreening/ui/DrScreeningFxApp.java',
    pipelineStage: 'Stage 1 & 7 · Image Upload & Dashboard',
    officialUrl: 'https://openjfx.io/',
    summary:
      'Desktop GUI shell in pure Java allowing healthcare workers or students to load fundus photographs, toggle Grad-CAM heatmaps, inspect uncertainty warnings, and switch between English and Hindi.',
    whyChosen:
      'Runs offline on clinic laptops in rural India without requiring cloud connectivity, while rendering native high-DPI image canvases and Devanagari script.',
    keyClasses: ['Application', 'FileChooser', 'Canvas', 'ComboBox', 'PixelWriter'],
    code: `package com.drscreening.ui;

import com.drscreening.model.ScreeningResponse;
import com.drscreening.service.MultilingualService;
import com.drscreening.service.ScreeningPipelineService;
import javafx.application.Application;
import javafx.geometry.Insets;
import javafx.scene.Scene;
import javafx.scene.canvas.Canvas;
import javafx.scene.control.*;
import javafx.scene.image.Image;
import javafx.scene.layout.*;
import javafx.stage.FileChooser;
import javafx.stage.Stage;
import java.io.File;

/**
 * Dr.Screening JavaFX Desktop Application.
 * Educational/research prototype — AI is not a doctor.
 */
public class DrScreeningFxApp extends Application {

    private final ScreeningPipelineService pipeline = new ScreeningPipelineService();
    private final MultilingualService i18n = new MultilingualService();
    private final Canvas fundusCanvas = new Canvas(420, 420);
    private final Label statusBanner = new Label("Ready — Select a retinal image");
    private final TextArea resultDetails = new TextArea();
    private String activeLang = "en";

    @Override
    public void start(Stage stage) {
        stage.setTitle("Dr.Screening — Uncertainty-Aware DR Screening (Educational Prototype)");

        Button uploadBtn = new Button("Load Retinal Fundus Image");
        ComboBox<String> langSelect = new ComboBox<>();
        langSelect.getItems().addAll("English (en)", "हिन्दी (hi)", "ಕನ್ನಡ (kn)", "मराठी (mr)");
        langSelect.getSelectionModel().selectFirst();

        Button speakBtn = new Button("Read Result Aloud (TTS)");
        HBox toolbar = new HBox(12, uploadBtn, langSelect, speakBtn);
        toolbar.setPadding(new Insets(12));

        resultDetails.setEditable(false);
        resultDetails.setWrapText(true);
        resultDetails.setPrefWidth(420);

        uploadBtn.setOnAction(e -> {
            FileChooser chooser = new FileChooser();
            chooser.getExtensionFilters().add(
                new FileChooser.ExtensionFilter("Retinal Images", "*.png", "*.jpg", "*.jpeg")
            );
            File file = chooser.showOpenDialog(stage);
            if (file != null) {
                runScreening(file);
            }
        });

        langSelect.setOnAction(e -> {
            activeLang = langSelect.getValue().contains("(hi)") ? "hi" : "en";
        });

        HBox workspace = new HBox(18, fundusCanvas, resultDetails);
        workspace.setPadding(new Insets(16));

        VBox root = new VBox(8, toolbar, statusBanner, workspace);
        stage.setScene(new Scene(root, 920, 560));
        stage.show();
    }

    private void runScreening(File imageFile) {
        Image fxImg = new Image(imageFile.toURI().toString(), 420, 420, true, true);
        fundusCanvas.getGraphicsContext2D().drawImage(fxImg, 0, 0);

        ScreeningResponse response = pipeline.executePipeline(imageFile.toPath());
        String localizedText = i18n.formatUserMessage(response, activeLang);

        if (response.isUncertain()) {
            statusBanner.setText("UNCERTAIN RESULT — Human / Professional Review Required");
        } else {
            statusBanner.setText("ACCEPTABLE SCREENING DISPLAY — Educational Prototype Only");
        }
        resultDetails.setText(localizedText);
    }

    public static void main(String[] args) {
        launch(args);
    }
}`,
  },
  {
    id: 'spring-boot',
    name: 'Spring Boot REST Backend',
    shortLabel: 'Spring Boot REST',
    layer: 'Backend API',
    artifactName: 'org.springframework.boot:spring-boot-starter-web:3.3.2',
    filePath: 'src/main/java/com/drscreening/api/ScreeningController.java',
    pipelineStage: 'Stage 1 · Web API & Pipeline Orchestrator',
    officialUrl: 'https://spring.io/projects/spring-boot',
    summary:
      'RESTful Java web backend orchestrating retinal upload validation, OpenCV preprocessing, ONNX/DJL inference, stability perturbations, Grad-CAM generation, and localized response delivery.',
    whyChosen:
      'Enables Dr.Screening to operate both as a standalone JavaFX desktop tool and as a browser-accessible clinic web server with clean separation of concerns.',
    keyClasses: ['@RestController', '@PostMapping', 'MultipartFile', 'ResponseEntity'],
    code: `package com.drscreening.api;

import com.drscreening.model.ScreeningResponse;
import com.drscreening.service.MultilingualService;
import com.drscreening.service.ScreeningPipelineService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

/**
 * Spring Boot REST Controller for Dr.Screening Web & Clinic Clients.
 */
@RestController
@RequestMapping("/api/v1")
public class ScreeningController {

    private final ScreeningPipelineService pipelineService;
    private final MultilingualService multilingualService;

    public ScreeningController(
            ScreeningPipelineService pipelineService,
            MultilingualService multilingualService) {
        this.pipelineService = pipelineService;
        this.multilingualService = multilingualService;
    }

    @PostMapping(value = "/screen", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> screenRetinalImage(
            @RequestParam("image") MultipartFile image,
            @RequestParam(value = "lang", defaultValue = "en") String lang) {
        try {
            if (image.isEmpty()) {
                return ResponseEntity.badRequest()
                    .body(Map.of("error", "Retinal image file is required."));
            }

            Path tempFile = Files.createTempFile("dr_fundus_", ".png");
            image.transferTo(tempFile);

            ScreeningResponse rawResult = pipelineService.executePipeline(tempFile);
            Files.deleteIfExists(tempFile);

            Map<String, Object> localizedView =
                multilingualService.toLocalizedPayload(rawResult, lang);

            return ResponseEntity.ok(Map.of(
                "machineResult", rawResult,
                "localizedDisplay", localizedView,
                "disclaimer", "Educational/research prototype only. AI is not a doctor."
            ));
        } catch (Exception ex) {
            return ResponseEntity.internalServerError()
                .body(Map.of("error", "Screening pipeline error: " + ex.getMessage()));
        }
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("service", "Dr.Screening Java Backend", "status", "READY");
    }
}`,
  },
  {
    id: 'onnx-runtime',
    name: 'ONNX Runtime Java',
    shortLabel: 'ONNX Runtime Java',
    layer: 'AI Inference',
    artifactName: 'com.microsoft.onnxruntime:onnxruntime:1.18.0',
    filePath: 'src/main/java/com/drscreening/inference/OnnxInferenceService.java',
    pipelineStage: 'Stage 3 · Direct JVM Model Inference',
    officialUrl: 'https://onnxruntime.ai/docs/get-started/with-java.html',
    summary:
      'Runs an exported PyTorch/TensorFlow diabetic retinopathy CNN model (.onnx) directly inside the JVM without needing a Python runtime process.',
    whyChosen:
      'Eliminates Python bridge overhead for second-year Java deployment while providing deterministic tensor execution and softmax confidence extraction.',
    keyClasses: ['OrtEnvironment', 'OrtSession', 'OnnxTensor', 'OrtSession.Result'],
    code: `package com.drscreening.inference;

import ai.onnxruntime.*;
import java.nio.FloatBuffer;
import java.util.Collections;

/**
 * Runs an exported ONNX retinal screening model directly inside Java/JVM.
 * Outputs raw model scores — never interpreted as medical certainty.
 */
public class OnnxInferenceService implements AutoCloseable {

    private final OrtEnvironment env;
    private final OrtSession session;

    public OnnxInferenceService(String onnxModelPath) throws OrtException {
        this.env = OrtEnvironment.getEnvironment();
        OrtSession.SessionOptions opts = new OrtSession.SessionOptions();
        opts.setOptimizationLevel(OrtSession.SessionOptions.OptLevel.ALL_OPT);
        this.session = env.createSession(onnxModelPath, opts);
    }

    /**
     * @param chwTensor normalized 1 x 3 x 224 x 224 float buffer
     * @return raw probability for POSSIBLE_DR_SIGNS (0.0 to 1.0)
     */
    public double predictRawScore(float[] chwTensor) throws OrtException {
        long[] shape = new long[]{1, 3, 224, 224};
        String inputName = session.getInputNames().iterator().next();

        try (OnnxTensor inputTensor = OnnxTensor.createTensor(
                env, FloatBuffer.wrap(chwTensor), shape);
             OrtSession.Result result = session.run(
                Collections.singletonMap(inputName, inputTensor))) {

            float[][] logits = (float[][]) result.get(0).getValue();
            double[] probs = softmax(logits[0]);
            return probs[1]; // Class 1: POSSIBLE_DR_SIGNS
        }
    }

    private double[] softmax(float[] logits) {
        double max = Math.max(logits[0], logits[1]);
        double exp0 = Math.exp(logits[0] - max);
        double exp1 = Math.exp(logits[1] - max);
        double sum = exp0 + exp1;
        return new double[]{exp0 / sum, exp1 / sum};
    }

    @Override
    public void close() throws OrtException {
        session.close();
        env.close();
    }
}`,
  },
  {
    id: 'djl',
    name: 'Deep Java Library (DJL)',
    shortLabel: 'Deep Java Library (DJL)',
    layer: 'AI Inference',
    artifactName: 'ai.djl:api:0.28.0',
    filePath: 'src/main/java/com/drscreening/inference/DjlEngineAdapter.java',
    pipelineStage: 'Stage 3 · Alternative JVM Deep Learning Engine',
    officialUrl: 'https://docs.djl.ai/',
    summary:
      'Engine-agnostic Java deep-learning framework supporting PyTorch, ONNX, and TensorFlow SavedModels with built-in image preprocessing pipelines and ImageFactory translators.',
    whyChosen:
      'Provides clean Java-idiomatic Translator pipelines for resizing, normalization, and batching without manual NCHW array indexing.',
    keyClasses: ['Criteria', 'ZooModel', 'Predictor', 'ImageFactory', 'Classifications'],
    code: `package com.drscreening.inference;

import ai.djl.ModelException;
import ai.djl.inference.Predictor;
import ai.djl.modality.Classifications;
import ai.djl.modality.cv.Image;
import ai.djl.modality.cv.ImageFactory;
import ai.djl.modality.cv.transform.Normalize;
import ai.djl.modality.cv.transform.Resize;
import ai.djl.modality.cv.transform.ToTensor;
import ai.djl.modality.cv.translator.ImageClassificationTranslator;
import ai.djl.repository.zoo.Criteria;
import ai.djl.repository.zoo.ZooModel;
import ai.djl.translate.TranslateException;

import java.io.IOException;
import java.nio.file.Path;
import java.util.List;

/**
 * Alternative JVM deep learning backend using Deep Java Library (DJL).
 */
public class DjlEngineAdapter {

    private static final List<String> CLASSES =
        List.of("NO_APPARENT_SIGNS", "POSSIBLE_DR_SIGNS");

    public Classifications runInference(Path modelDir, Path fundusImagePath)
            throws IOException, ModelException, TranslateException {

        ImageClassificationTranslator translator = ImageClassificationTranslator.builder()
            .addTransform(new Resize(224, 224))
            .addTransform(new ToTensor())
            .addTransform(new Normalize(
                new float[]{0.485f, 0.456f, 0.406f},
                new float[]{0.229f, 0.224f, 0.225f}))
            .optSynset(CLASSES)
            .optApplySoftmax(true)
            .build();

        Criteria<Image, Classifications> criteria = Criteria.builder()
            .setTypes(Image.class, Classifications.class)
            .optModelPath(modelDir)
            .optEngine("OnnxRuntime")
            .optTranslator(translator)
            .build();

        try (ZooModel<Image, Classifications> model = criteria.loadModel();
             Predictor<Image, Classifications> predictor = model.newPredictor()) {
            Image img = ImageFactory.getInstance().fromFile(fundusImagePath);
            return predictor.predict(img);
        }
    }
}`,
  },
  {
    id: 'opencv-java',
    name: 'OpenCV Java',
    shortLabel: 'OpenCV Java',
    layer: 'Vision & XAI',
    artifactName: 'org.openpnp:opencv:4.9.0-0',
    filePath: 'src/main/java/com/drscreening/vision/RetinalQualityAnalyzer.java',
    pipelineStage: 'Stage 2 & 4 · Quality Gate & Perturbation Generator',
    officialUrl: 'https://opencv.org/',
    summary:
      'Performs retinal image loading, circular fundus mask detection, Laplacian blur variance measurement, illumination/contrast checking, and controlled self-challenge perturbations.',
    whyChosen:
      'Prevents poor-quality, underexposed, or motion-blurred fundus scans from reaching a confident-looking display without quality warnings.',
    keyClasses: ['Mat', 'Imgproc.Laplacian', 'Core.meanStdDev', 'Imgcodecs.imread'],
    code: `package com.drscreening.vision;

import com.drscreening.model.ImageQualityReport;
import org.opencv.core.*;
import org.opencv.imgcodecs.Imgcodecs;
import org.opencv.imgproc.Imgproc;

/**
 * OpenCV Java preprocessing, quality measurement, and controlled perturbations.
 */
public class RetinalQualityAnalyzer {

    public ImageQualityReport inspect(String imagePath) {
        Mat bgr = Imgcodecs.imread(imagePath);
        Mat gray = new Mat();
        Imgproc.cvtColor(bgr, gray, Imgproc.COLOR_BGR2GRAY);

        // 1. Laplacian variance for sharpness / blur detection
        Mat laplacian = new Mat();
        Imgproc.Laplacian(gray, laplacian, CvType.CV_64F);
        MatOfDouble lapMean = new MatOfDouble();
        MatOfDouble lapStd = new MatOfDouble();
        Core.meanStdDev(laplacian, lapMean, lapStd);
        double sharpnessVariance = Math.pow(lapStd.get(0, 0)[0], 2);

        // 2. Mean illumination & contrast spread inside retinal circle
        Mat mask = new Mat();
        Imgproc.threshold(gray, mask, 20, 255, Imgproc.THRESH_BINARY);
        MatOfDouble mean = new MatOfDouble();
        MatOfDouble std = new MatOfDouble();
        Core.meanStdDev(gray, mean, std, mask);

        double brightness = mean.get(0, 0)[0];
        double contrast = std.get(0, 0)[0];
        double coverage = (double) Core.countNonZero(mask) / (gray.rows() * gray.cols());

        boolean isPoor = sharpnessVariance < 65.0 || brightness < 42.0
            || contrast < 22.0 || coverage < 0.35;

        return new ImageQualityReport(
            isPoor ? "Poor" : "Good",
            sharpnessVariance,
            brightness,
            contrast,
            coverage
        );
    }

    public Mat applyBrightnessPerturbation(Mat source, double betaDelta) {
        Mat out = new Mat();
        source.convertTo(out, -1, 1.0, betaDelta);
        return out;
    }

    public Mat applyContrastPerturbation(Mat source, double alphaScale) {
        Mat out = new Mat();
        source.convertTo(out, -1, alphaScale, 0);
        return out;
    }

    public Mat applyCenterCropPerturbation(Mat source, double keepRatio) {
        int newW = (int) (source.cols() * keepRatio);
        int newH = (int) (source.rows() * keepRatio);
        int x = (source.cols() - newW) / 2;
        int y = (source.rows() - newH) / 2;
        Mat cropped = new Mat(source, new Rect(x, y, newW, newH));
        Mat resized = new Mat();
        Imgproc.resize(cropped, resized, source.size());
        return resized;
    }
}`,
  },
  {
    id: 'grad-cam',
    name: 'Grad-CAM Explainability',
    shortLabel: 'Grad-CAM XAI',
    layer: 'Vision & XAI',
    artifactName: 'com.drscreening.xai.GradCamExplainer',
    filePath: 'src/main/java/com/drscreening/xai/GradCamExplainer.java',
    pipelineStage: 'Stage 5 · Visual Explanation & Spatial Consistency',
    summary:
      'Computes class-activation heatmaps showing which retinal regions influenced the AI model, and measures spatial IoU overlap across perturbations to check explanation consistency.',
    whyChosen:
      'Ensures transparency for educators and clinicians while explicitly warning that heatmaps explain model attention—not medical lesions.',
    keyClasses: ['GradCamExplainer', 'HeatmapMatrix', 'IoUConsistencyMetric'],
    code: `package com.drscreening.xai;

/**
 * Generates Grad-CAM attribution maps from the final CNN feature maps
 * and measures explanation consistency across self-challenge perturbations.
 *
 * Disclaimer: Heatmap explains model behavior, NOT proof of a medical lesion.
 */
public class GradCamExplainer {

    /**
     * Combines feature maps F_k with class gradient weights alpha_k:
     * L_GradCAM = ReLU( sum_k(alpha_k * F_k) )
     */
    public float[][] computeHeatmap(float[][][] featureMaps, float[] channelWeights) {
        int channels = featureMaps.length;
        int h = featureMaps[0].length;
        int w = featureMaps[0][0].length;
        float[][] cam = new float[h][w];
        float maxVal = 1e-6f;

        for (int c = 0; c < channels; c++) {
            float weight = channelWeights[c];
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    cam[y][x] += weight * featureMaps[c][y][x];
                }
            }
        }

        // Apply ReLU and normalize to [0, 1]
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                cam[y][x] = Math.max(0f, cam[y][x]);
                if (cam[y][x] > maxVal) maxVal = cam[y][x];
            }
        }
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                cam[y][x] /= maxVal;
            }
        }
        return cam;
    }

    /**
     * Measures spatial IoU consistency between base Grad-CAM and perturbed Grad-CAM.
     */
    public double measureConsistencyIoU(float[][] baseCam, float[][] perturbedCam, float threshold) {
        int intersection = 0;
        int union = 0;
        for (int y = 0; y < baseCam.length; y++) {
            for (int x = 0; x < baseCam[0].length; x++) {
                boolean a = baseCam[y][x] >= threshold;
                boolean b = perturbedCam[y][x] >= threshold;
                if (a && b) intersection++;
                if (a || b) union++;
            }
        }
        return union == 0 ? 0.0 : (double) intersection / union;
    }
}`,
  },
  {
    id: 'reliability-monitor',
    name: 'Uncertainty & Reliability Monitor',
    shortLabel: 'Reliability Monitor',
    layer: 'Language & Safety',
    artifactName: 'com.drscreening.safety.ReliabilityMonitor',
    filePath: 'src/main/java/com/drscreening/safety/ReliabilityMonitor.java',
    pipelineStage: 'Stage 5 · Conservative Decision Gate (UNCERTAIN Rule)',
    summary:
      'Decouples raw model confidence from application reliability. Refuses to present a confident screening display whenever image quality, perturbation stability, or XAI consistency fails.',
    whyChosen:
      'Enforces the project core principle: "AI Is Not a Doctor — the system must be allowed to say UNCERTAIN."',
    keyClasses: ['ReliabilityMonitor', 'ReliabilityDecision', 'StabilityResult'],
    code: `package com.drscreening.safety;

/**
 * Conservative Reliability Monitor.
 * Core Principle: High model confidence (e.g. 87%) is NEVER proof of correctness.
 */
public class ReliabilityMonitor {

    public enum Decision {
        ACCEPTABLE_SCREENING_DISPLAY,
        UNCERTAIN_HUMAN_REVIEW
    }

    public Decision evaluate(
            double rawModelScorePct,
            String imageQualityLevel,
            String stabilityLevel,
            String explanationConsistencyLevel) {

        if ("Poor".equalsIgnoreCase(imageQualityLevel)) {
            return Decision.UNCERTAIN_HUMAN_REVIEW;
        }
        if ("Low".equalsIgnoreCase(stabilityLevel)
                || "Low".equalsIgnoreCase(explanationConsistencyLevel)) {
            return Decision.UNCERTAIN_HUMAN_REVIEW;
        }
        if (rawModelScorePct >= 42.0 && rawModelScorePct <= 58.0
                && !"High".equalsIgnoreCase(stabilityLevel)) {
            return Decision.UNCERTAIN_HUMAN_REVIEW;
        }
        return Decision.ACCEPTABLE_SCREENING_DISPLAY;
    }
}`,
  },
  {
    id: 'multilingual-tts',
    name: 'Multilingual Layer + Voice Output',
    shortLabel: 'Multilingual + TTS',
    layer: 'Language & Safety',
    artifactName: 'com.drscreening.i18n.MultilingualService',
    filePath: 'src/main/java/com/drscreening/i18n/MultilingualService.java',
    pipelineStage: 'Stage 6 · Rural India Language & Speech Layer',
    summary:
      'Strictly separates internal machine-readable screening signals from user-facing English, Hindi, and regional Indian languages, with voice synthesis for users with limited literacy.',
    whyChosen:
      'Guarantees translation never alters raw AI results or turns a screening score into an exaggerated medical claim.',
    keyClasses: ['MultilingualService', 'ResourceBundle', 'SpeechSynthesizer'],
    code: `package com.drscreening.i18n;

import com.drscreening.model.ScreeningResponse;
import java.util.Map;

/**
 * Separates machine-readable ScreeningResponse from human-facing language layer.
 * Version 1: English + Hindi, extensible to Kannada, Marathi, Tamil, Bengali.
 */
public class MultilingualService {

    public String formatUserMessage(ScreeningResponse r, String langCode) {
        if ("hi".equalsIgnoreCase(langCode)) {
            if (r.isUncertain()) {
                return "अनिश्चित परिणाम (UNCERTAIN): AI ने एक अनुमान दिया, लेकिन विश्वसनीयता जांच असफल रही। "
                    + "कृपया दूसरी साफ छवि लें और नेत्र विशेषज्ञ से जांच करवाएं। "
                    + "(केवल शैक्षिक प्रोटोटाइप — AI डॉक्टर नहीं है)";
            }
            return "स्क्रीनिंग संकेत: " + r.getPredictedLabel()
                + " | गुणवत्ता: " + r.getQualityLevel()
                + " | कृपया आंखों के डॉक्टर से परामर्श लें।";
        }

        if (r.isUncertain()) {
            return "UNCERTAIN RESULT: The AI produced a prediction ("
                + Math.round(r.getRawScorePct())
                + "% raw score), but reliability checks indicate it may be unreliable. "
                + "Please obtain another image and/or seek professional evaluation.";
        }
        return "SCREENING INDICATION: " + r.getPredictedLabel()
            + " (Educational prototype only — AI is not a doctor).";
    }

    public Map<String, Object> toLocalizedPayload(ScreeningResponse r, String lang) {
        return Map.of(
            "language", lang,
            "uncertain", r.isUncertain(),
            "message", formatUserMessage(r, lang)
        );
    }
}`,
  },
  {
    id: 'huggingface-client',
    name: 'Hugging Face Inference Provider',
    shortLabel: 'Hugging Face API',
    layer: 'AI Inference',
    artifactName: 'java.net.http.HttpClient',
    filePath: 'src/main/java/com/drscreening/inference/HfExperimentClient.java',
    pipelineStage: 'Optional Hosted Inference (Research Data Only)',
    officialUrl: 'https://huggingface.co/docs/inference-providers/tasks/image-classification',
    summary:
      'Optional Java 21 HttpClient adapter for experimenting with hosted vision models on public research datasets—never for real patient PII without explicit privacy controls.',
    whyChosen:
      'Allows students to benchmark pre-trained ViT/ResNet weights before exporting a compact ONNX model for offline Java inference.',
    keyClasses: ['HttpClient', 'HttpRequest', 'HttpResponse'],
    code: `package com.drscreening.inference;

import java.net.URI;
import java.net.http.*;
import java.nio.file.Path;
import java.time.Duration;

/**
 * Optional Hugging Face Inference Provider client for public research datasets.
 * SAFETY RULE: Never send real patient images without authorization & privacy controls.
 */
public class HfExperimentClient {

    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    public String classifyResearchImage(String endpointUrl, String apiToken, Path imagePath)
            throws Exception {
        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(endpointUrl))
            .header("Authorization", "Bearer " + apiToken)
            .header("Content-Type", "application/octet-stream")
            .POST(HttpRequest.BodyPublishers.ofFile(imagePath))
            .build();

        HttpResponse<String> response = http.send(
            request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() >= 400) {
            throw new IllegalStateException("Inference API error: HTTP " + response.statusCode());
        }
        return response.body();
    }
}`,
  },
  {
    id: 'maven-pom',
    name: 'Maven Build & Dependencies',
    shortLabel: 'Maven (pom.xml)',
    layer: 'Build & Config',
    artifactName: 'pom.xml · Java 21 LTS',
    filePath: 'pom.xml',
    pipelineStage: 'Project Build Manifest',
    summary:
      'Complete Apache Maven configuration unifying Java 21, Spring Boot 3.3 REST, JavaFX 21 UI, ONNX Runtime Java, Deep Java Library (DJL), and OpenCV Java.',
    whyChosen:
      'Standardized reproducible build configuration ready for IntelliJ IDEA, VS Code Java, or Eclipse evaluation.',
    keyClasses: ['onnxruntime', 'djl-api', 'opencv', 'spring-boot-starter-web', 'javafx-controls'],
    code: `<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <groupId>com.drscreening</groupId>
    <artifactId>dr-screening-java</artifactId>
    <version>1.0.0-EDU</version>
    <name>Dr.Screening — Uncertainty-Aware DR Screening Prototype</name>

    <properties>
        <java.version>21</java.version>
        <spring-boot.version>3.3.2</spring-boot.version>
        <javafx.version>21.0.2</javafx.version>
        <onnxruntime.version>1.18.0</onnxruntime.version>
        <djl.version>0.28.0</djl.version>
    </properties>

    <dependencies>
        <!-- Spring Boot REST Backend -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
            <version>\${spring-boot.version}</version>
        </dependency>

        <!-- JavaFX Desktop Interface -->
        <dependency>
            <groupId>org.openjfx</groupId>
            <artifactId>javafx-controls</artifactId>
            <version>\${javafx.version}</version>
        </dependency>

        <!-- ONNX Runtime Java (Direct JVM Model Inference) -->
        <dependency>
            <groupId>com.microsoft.onnxruntime</groupId>
            <artifactId>onnxruntime</artifactId>
            <version>\${onnxruntime.version}</version>
        </dependency>

        <!-- Deep Java Library (DJL) -->
        <dependency>
            <groupId>ai.djl</groupId>
            <artifactId>api</artifactId>
            <version>\${djl.version}</version>
        </dependency>

        <!-- OpenCV Java (Quality Metrics & Perturbations) -->
        <dependency>
            <groupId>org.openpnp</groupId>
            <artifactId>opencv</artifactId>
            <version>4.9.0-0</version>
        </dependency>
    </dependencies>
</project>`,
  },
];

export const JAVA_PROJECT_README = `# Dr.Screening — Java + AI Educational Research Prototype

Title: Uncertainty-Aware, Explainable and Multilingual AI for Diabetic Retinopathy Screening in Rural India

## Architecture Pipeline
Retinal Image -> OpenCV Quality Check -> ONNX/DJL Inference -> Self-Challenge Stability Test + Grad-CAM XAI -> Reliability Monitor (UNCERTAIN Gate) -> Multilingual Layer (EN/HI/Regional + TTS) -> JavaFX / Web Dashboard

## Safety Rules
1. AI is NOT a doctor and never diagnoses a patient.
2. Raw model scores (e.g. 87%) are never presented as diagnostic certainty.
3. Poor-quality or unstable predictions automatically trigger UNCERTAIN / HUMAN REVIEW.
4. Educational/research prototype only — not for clinical deployment.
`;
