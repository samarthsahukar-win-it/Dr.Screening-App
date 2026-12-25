package com.drscreening.desktop;

import com.drscreening.model.GradCamRegion;
import com.drscreening.model.ImageQualityMetrics;
import com.drscreening.model.LocalizedView;
import com.drscreening.model.PerturbationRun;
import com.drscreening.model.ReliabilityDecision;
import com.drscreening.model.SampleCase;
import com.drscreening.model.ScreeningResult;
import com.drscreening.service.ImageQualityAnalyzer;
import com.drscreening.service.MultilingualService;
import com.drscreening.service.ReliabilityMonitor;
import com.drscreening.service.SampleCaseRepository;
import com.drscreening.service.StabilityAndXaiService;
import javafx.application.Application;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.CheckBox;
import javafx.scene.control.ComboBox;
import javafx.scene.control.Label;
import javafx.scene.control.Separator;
import javafx.scene.image.Image;
import javafx.scene.image.ImageView;
import javafx.scene.layout.BorderPane;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Priority;
import javafx.scene.layout.VBox;
import javafx.stage.FileChooser;
import javafx.stage.Stage;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.InputStream;
import java.util.Base64;
import java.util.List;

/**
 * Pure JavaFX 21 desktop application for Dr.Screening.
 * Reuses the exact same Java quality analyzer, perturbation/heatmap service,
 * conservative reliability monitor, and 6-language layer as the web app.
 *
 * Launch with: mvn javafx:run
 */
public class DrScreeningFxApp extends Application {

    private final SampleCaseRepository sampleRepo = new SampleCaseRepository();
    private final ImageQualityAnalyzer qualityAnalyzer = new ImageQualityAnalyzer();
    private final StabilityAndXaiService stabilityService = new StabilityAndXaiService();
    private final ReliabilityMonitor reliabilityMonitor = new ReliabilityMonitor();
    private final MultilingualService multilingualService = new MultilingualService();

    private ImageView imageView;
    private CheckBox showHeatmapBox;
    private ComboBox<String> sampleCombo;
    private ComboBox<String> langCombo;
    private Label badgeLabel;
    private Label headlineLabel;
    private Label bodyLabel;
    private Label nextStepLabel;
    private Label metricsLabel;
    private VBox resultCard;

    private ScreeningResult currentResult;

    @Override
    public void start(Stage stage) {
        stage.setTitle("Dr.Screening — Diabetic Retinopathy Screening (JavaFX Desktop)");

        BorderPane root = new BorderPane();
        root.setStyle("-fx-background-color: #f4f7f8; -fx-font-family: 'Segoe UI', 'Sans-Serif';");

        // Header
        VBox header = new VBox(2);
        header.setPadding(new Insets(16, 22, 16, 22));
        header.setStyle("-fx-background-color: #0f766e;");
        Label title = new Label("Dr.Screening");
        title.setStyle("-fx-text-fill: white; -fx-font-size: 20px; -fx-font-weight: bold;");
        Label subtitle = new Label("Uncertainty-Aware & Explainable Eye Screening · Educational Prototype Only");
        subtitle.setStyle("-fx-text-fill: #ccfbf1; -fx-font-size: 12px;");
        header.getChildren().addAll(title, subtitle);
        root.setTop(header);

        // Left image panel
        VBox left = new VBox(12);
        left.setPadding(new Insets(20));
        left.setAlignment(Pos.TOP_CENTER);

        HBox controls = new HBox(10);
        controls.setAlignment(Pos.CENTER_LEFT);
        sampleCombo = new ComboBox<>();
        for (SampleCase c : sampleRepo.findAll()) {
            sampleCombo.getItems().add(c.code() + " — " + c.shortTitle());
        }
        sampleCombo.getSelectionModel().select(1);
        sampleCombo.setOnAction(e -> loadSelectedSample());

        Button openBtn = new Button("Open Eye Photo...");
        openBtn.setOnAction(e -> chooseLocalPhoto(stage));
        controls.getChildren().addAll(sampleCombo, openBtn);

        imageView = new ImageView();
        imageView.setFitWidth(360);
        imageView.setFitHeight(360);
        imageView.setPreserveRatio(true);

        showHeatmapBox = new CheckBox("Show where AI looked (Heatmap)");
        showHeatmapBox.setSelected(true);
        showHeatmapBox.setOnAction(e -> refreshImage());

        left.getChildren().addAll(controls, imageView, showHeatmapBox);

        // Right result panel
        resultCard = new VBox(12);
        resultCard.setPadding(new Insets(20));
        resultCard.setStyle("-fx-background-color: white; -fx-background-radius: 12; -fx-border-color: #dce5e7; -fx-border-radius: 12;");

        HBox langRow = new HBox(10);
        langRow.setAlignment(Pos.CENTER_LEFT);
        Label langLbl = new Label("Language:");
        langLbl.setStyle("-fx-font-weight: bold; -fx-text-fill: #334155;");
        langCombo = new ComboBox<>();
        for (MultilingualService.LanguageOption opt : multilingualService.getSupportedLanguages()) {
            langCombo.getItems().add(opt.code() + " — " + opt.nativeName() + " (" + opt.englishName() + ")");
        }
        langCombo.getSelectionModel().select(0);
        langCombo.setOnAction(e -> refreshText());
        langRow.getChildren().addAll(langLbl, langCombo);

        badgeLabel = new Label();
        badgeLabel.setPadding(new Insets(4, 10, 4, 10));
        badgeLabel.setStyle("-fx-background-radius: 6; -fx-font-weight: bold; -fx-font-size: 12px;");

        headlineLabel = new Label();
        headlineLabel.setWrapText(true);
        headlineLabel.setStyle("-fx-font-size: 18px; -fx-font-weight: bold; -fx-text-fill: #0f172a;");

        bodyLabel = new Label();
        bodyLabel.setWrapText(true);
        bodyLabel.setStyle("-fx-font-size: 13px; -fx-text-fill: #334155;");

        nextStepLabel = new Label();
        nextStepLabel.setWrapText(true);
        nextStepLabel.setStyle("-fx-font-size: 13px; -fx-font-weight: bold; -fx-text-fill: #0f766e;");

        metricsLabel = new Label();
        metricsLabel.setWrapText(true);
        metricsLabel.setStyle("-fx-font-size: 12px; -fx-text-fill: #475569;");

        Label disclaimer = new Label("AI is not a doctor and never diagnoses patients. Always consult an eye specialist.");
        disclaimer.setWrapText(true);
        disclaimer.setStyle("-fx-font-size: 11px; -fx-text-fill: #64748b;");

        resultCard.getChildren().addAll(
            langRow, new Separator(), badgeLabel, headlineLabel, bodyLabel, nextStepLabel,
            new Separator(), metricsLabel, disclaimer
        );

        HBox content = new HBox(20, left, resultCard);
        content.setPadding(new Insets(16));
        HBox.setHgrow(resultCard, Priority.ALWAYS);
        root.setCenter(content);

        loadSelectedSample();

        Scene scene = new Scene(root, 900, 560);
        stage.setScene(scene);
        stage.show();
    }

    private void loadSelectedSample() {
        int idx = Math.max(0, sampleCombo.getSelectionModel().getSelectedIndex());
        SampleCase sample = sampleRepo.findAll().get(idx);
        try (InputStream in = getClass().getResourceAsStream(sample.resourcePath())) {
            if (in == null) return;
            BufferedImage raw = ImageIO.read(in);
            BufferedImage img = qualityAnalyzer.normalizeSize(raw, 360);
            if (sample.applyPoorQualityDegradation()) {
                img = qualityAnalyzer.applyPoorQualityHaze(img);
            }
            ImageQualityMetrics quality = qualityAnalyzer.analyze(img);
            List<GradCamRegion> baseRegions = sample.baseRegions();
            PerturbationRun p1 = new PerturbationRun("b", "Brightness +14%", "", sample.brightnessClass(), sample.brightnessScore(), 0, !sample.brightnessClass().equals(sample.predictedClass()), baseRegions, "");
            PerturbationRun p2 = new PerturbationRun("c", "Contrast +18%", "", sample.contrastClass(), sample.contrastScore(), 0, !sample.contrastClass().equals(sample.predictedClass()), baseRegions, "");
            PerturbationRun p3 = new PerturbationRun("r", "Crop 90%", "", sample.cropClass(), sample.cropScore(), 0, !sample.cropClass().equals(sample.predictedClass()), baseRegions, "");

            StabilityAndXaiService.StabilityResult stab = stabilityService.computeStability(sample.rawModelScore(), sample.predictedClass(), List.of(p1, p2, p3));
            StabilityAndXaiService.ConsistencyResult cons = stabilityService.computeExplanationConsistency(
                baseRegions,
                List.of(
                    baseRegions.stream().map(r -> new GradCamRegion(r.x() + sample.brightnessShiftX(), r.y() + sample.brightnessShiftY(), r.radius(), r.weight(), r.note())).toList(),
                    baseRegions.stream().map(r -> new GradCamRegion(r.x() + sample.contrastShiftX(), r.y() + sample.contrastShiftY(), r.radius(), r.weight(), r.note())).toList(),
                    baseRegions.stream().map(r -> new GradCamRegion(r.x() + sample.cropShiftX(), r.y() + sample.cropShiftY(), r.radius(), r.weight(), r.note())).toList()
                )
            );
            ReliabilityDecision decision = reliabilityMonitor.evaluate(
                sample.rawModelScore(), sample.predictedClass(), quality,
                stab.level(), stab.maxScoreDelta(), stab.classFlipped(), cons.level(), cons.iouScore()
            );

            currentResult = new ScreeningResult(
                sample.id(), sample.fullTitle(), sample.datasetTag(), "JavaFX Offline Sample Mode",
                sample.predictedClass(), sample.rawModelScore(), sample.observations(), quality,
                stab.level(), stab.maxScoreDelta(), stab.classFlipped(), cons.level(), cons.iouScore(),
                decision, baseRegions, List.of(p1, p2, p3),
                stabilityService.toPngDataUrl(img),
                stabilityService.renderHeatmapDataUrl(img, baseRegions, 0.56f)
            );
            refreshImage();
            refreshText();
        } catch (Exception ex) {
            headlineLabel.setText("Error loading sample: " + ex.getMessage());
        }
    }

    private void chooseLocalPhoto(Stage stage) {
        FileChooser chooser = new FileChooser();
        chooser.setTitle("Select Retinal Fundus Photo");
        chooser.getExtensionFilters().add(
            new FileChooser.ExtensionFilter("Images", "*.png", "*.jpg", "*.jpeg")
        );
        File file = chooser.showOpenDialog(stage);
        if (file == null) return;
        try {
            BufferedImage raw = ImageIO.read(file);
            if (raw == null) return;
            BufferedImage img = qualityAnalyzer.normalizeSize(raw, 360);
            ImageQualityMetrics quality = qualityAnalyzer.analyze(img);
            List<GradCamRegion> regions = stabilityService.extractSaliencyRegions(img);
            ReliabilityDecision decision = reliabilityMonitor.evaluate(
                50, "NO_APPARENT_SIGNS", quality, "Moderate", 6.0, false, "Moderate", 60
            );
            currentResult = new ScreeningResult(
                "local", file.getName(), "Local Disk Upload", "Pure-Java Quality Check (Connect ONNX for CNN Score)",
                "QUALITY_ONLY", 0, quality.issues(), quality,
                "Moderate", 6.0, false, "Moderate", 60, decision, regions, List.of(),
                stabilityService.toPngDataUrl(img),
                stabilityService.renderHeatmapDataUrl(img, regions, 0.56f)
            );
            refreshImage();
            refreshText();
        } catch (Exception ex) {
            headlineLabel.setText("Could not open image: " + ex.getMessage());
        }
    }

    private void refreshImage() {
        if (currentResult == null) return;
        String url = showHeatmapBox.isSelected() ? currentResult.baseHeatmapDataUrl() : currentResult.baseImageDataUrl();
        int idx = url.indexOf(',');
        if (idx < 0) return;
        byte[] bytes = Base64.getDecoder().decode(url.substring(idx + 1));
        imageView.setImage(new Image(new ByteArrayInputStream(bytes)));
    }

    private void refreshText() {
        if (currentResult == null) return;
        String selected = langCombo.getSelectionModel().getSelectedItem();
        String code = (selected != null && selected.length() >= 2) ? selected.substring(0, 2) : "en";
        LocalizedView view = multilingualService.localize(currentResult, code);

        badgeLabel.setText(view.outcomeBadge());
        if (currentResult.reliability().isUncertain()) {
            badgeLabel.setStyle("-fx-background-color: #fef3c7; -fx-text-fill: #92400e; -fx-background-radius: 6; -fx-font-weight: bold;");
        } else if ("SCREENING_POSSIBLE_SIGNS".equals(currentResult.reliability().summaryCode())) {
            badgeLabel.setStyle("-fx-background-color: #fee2e2; -fx-text-fill: #991b1b; -fx-background-radius: 6; -fx-font-weight: bold;");
        } else {
            badgeLabel.setStyle("-fx-background-color: #d1fae5; -fx-text-fill: #065f46; -fx-background-radius: 6; -fx-font-weight: bold;");
        }

        headlineLabel.setText(view.headline());
        bodyLabel.setText(view.bodyMessage());
        nextStepLabel.setText(view.nextStepHeading() + ": " + view.nextStepAction());
        metricsLabel.setText(String.format(
            "%s: %s (Sharpness %d)   |   %s: %s (±%.1f%%)   |   %s: %s (%d%% IoU)",
            view.qualityLabel(), view.qualityValue(), currentResult.imageQuality().sharpnessScore(),
            view.stabilityLabel(), view.stabilityValue(), currentResult.maxScoreDelta(),
            view.consistencyLabel(), view.consistencyValue(), currentResult.iouScore()
        ));
    }

    public static void main(String[] args) {
        launch(args);
    }
}
