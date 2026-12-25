# Dr.Screening

Uncertainty-Aware, Explainable, and Multilingual Diabetic Retinopathy Screening Prototype.

> **Educational & Research Prototype Only:** AI is not a doctor and does not diagnose patients.

## 1. Complete Pure-Java 21 App & Website (`java-dr-screening/`)

The full backend, web frontend, and desktop GUI are built in **100% Java 21** (zero Node/React required) inside [`java-dr-screening/`](java-dr-screening/):

- **Backend**: Spring Boot 3.3.4 (`ScreeningController`, `ScreeningPipelineService`, `ReliabilityMonitor`)
- **Web Frontend**: Thymeleaf server-side HTML templates + clean CSS
- **Desktop GUI**: JavaFX 21 (`DrScreeningFxApp`)
- **Image Quality & Heatmaps**: Pure JDK `BufferedImage`, `ConvolveOp`, and `Graphics2D`
- **Optional Local AI**: ONNX Runtime Java (`DR_ONNX_MODEL_PATH`)
- **Optional Live Vision & Natural Voice**: Java 21 `HttpClient` (`GEMINI_API_KEY`)
- **Unit Tests**: JUnit 5 (`ReliabilityMonitorTest`)

### Run the Java Project in VS Code
1. Install **JDK 21**, **Apache Maven**, and the **Extension Pack for Java** in VS Code.
2. Open the `java-dr-screening` folder in VS Code (`Terminal → New Terminal`).
3. Run the tests:
   ```bash
   mvn test
   ```
4. Start the **Java Web App & Website** on `http://localhost:8080`:
   ```bash
   mvn spring-boot:run
   ```
5. Or launch the **JavaFX Desktop App**:
   ```bash
   mvn javafx:run
   ```

*(Optional)* Copy `java-dr-screening/.env.example` or export `GEMINI_API_KEY` for live photo checks & natural Indian-language voice audio, or `DR_ONNX_MODEL_PATH` to run a local `.onnx` CNN inside the JVM.

---

## 2. Hosted Preview Web App (Root Directory)

The root directory runs the live browser preview on port 3000 (`npm install && npm run dev`).

## Push to Your Own GitHub Repository

1. Create a new empty repository on [GitHub](https://github.com/new) (do **not** initialize with README/license).
2. In VS Code's terminal inside this folder, run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Dr.Screening (Java 21 + Preview)"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
