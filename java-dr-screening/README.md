# Dr.Screening — Pure Java 21 Application & Website

Uncertainty-Aware, Explainable, and Multilingual Diabetic Retinopathy Screening Prototype built with **Java 21**, **Spring Boot 3.3**, **Thymeleaf**, **JavaFX 21**, **JDK Image Processing (`BufferedImage`)**, **ONNX Runtime Java**, and **Maven**.

> **Educational & Research Prototype Only:** AI is not a doctor and does not diagnose patients.

## Requirements
- **Java JDK 21** (verify with `java -version`)
- **Apache Maven 3.9+** (verify with `mvn -version`)
- **VS Code** with the *Extension Pack for Java*

## Run the Java Web App & Website (Spring Boot + Thymeleaf)
1. Open the `java-dr-screening` folder in VS Code.
2. Open the terminal and run:
   ```bash
   mvn spring-boot:run
   ```
3. Open your browser to:
   ```
   http://localhost:8080
   ```

*(Optional)* For live AI vision checks and natural multilingual voice audio (`/api/tts`), set `GEMINI_API_KEY` before running:
- **Windows PowerShell:**
  ```powershell
  $env:GEMINI_API_KEY="YOUR_KEY"
  mvn spring-boot:run
  ```
- **macOS / Linux:**
  ```bash
  export GEMINI_API_KEY="YOUR_KEY"
  mvn spring-boot:run
  ```

Without an API key, all 4 built-in retinal samples, pixel quality checks, perturbation stability tests, Grad-CAM-style heatmaps, the conservative `UNCERTAIN` reliability gate, the 6-language UI (English, Hindi, Kannada, Marathi, Tamil, Bengali), the Project Website, and the Tech Stack viewer run offline in pure Java.

## Run the JavaFX Desktop Window
```bash
mvn javafx:run
```

## Run Unit Tests
```bash
mvn test
```

## Project Structure
- `com.drscreening.DrScreeningApplication` — Spring Boot web server entry point
- `com.drscreening.controller.ScreeningController` — Web pages (`/`, `/stability`, `/website`, `/techstack`) and REST API (`/api/screen`, `/api/tts`, `/api/health`)
- `com.drscreening.service.ImageQualityAnalyzer` — Pure Java retinal sharpness (Laplacian), brightness, contrast, glare, and coverage analyzer
- `com.drscreening.service.StabilityAndXaiService` — Controlled perturbations (brightness, contrast, center crop), heatmap overlay generator, and IoU consistency calculator
- `com.drscreening.service.ReliabilityMonitor` — Conservative safety gate enforcing `UNCERTAIN_HUMAN_REVIEW`
- `com.drscreening.service.MultilingualService` — Separated English, Hindi, Kannada, Marathi, Tamil, and Bengali messages + natural spoken scripts
- `com.drscreening.service.GeminiClientService` — Java 21 `HttpClient` integration for optional live vision and natural TTS audio
- `com.drscreening.service.OnnxInferenceService` — Optional ONNX Runtime Java model loader
- `com.drscreening.desktop.DrScreeningFxApp` — JavaFX 21 desktop interface
