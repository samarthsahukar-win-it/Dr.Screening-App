# Dr.Screening

Uncertainty-Aware, Explainable, and Multilingual Diabetic Retinopathy Screening Prototype.

> **Educational & Research Prototype Only:** AI is not a doctor and does not diagnose patients.

## Run Locally in VS Code

### Prerequisites
- [Node.js](https://nodejs.org/) (v20+ recommended; includes `npm`)
- [VS Code](https://code.visualstudio.com/)

### Setup Steps
1. Open this project folder in **VS Code**.
2. Open the integrated terminal (**Terminal → New Terminal**).
3. Install dependencies:
   ```bash
   npm install
   ```
4. *(Optional — required only for live AI image checks and natural multilingual voice audio)*  
   Copy `.env.example` to `.env` and add your API key:
   ```bash
   cp .env.example .env
   ```
   On Windows PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```
   Then set `GEMINI_API_KEY="YOUR_KEY"` inside `.env`.  
   *(Without a key, all 4 built-in sample eye scans, Grad-CAM focus view, Stability Lab, Project Website, and Java Tech Stack viewer still work offline.)*
5. Start the app:
   ```bash
   npm run dev
   ```
6. Open your browser to:
   ```
   http://localhost:3000
   ```

### Other Useful Commands
- `npm run build` — Build the production bundle into `dist/`
- `npm run lint` — Type-check the TypeScript codebase (`tsc --noEmit`)
- `npx tsx --test src/core/reliabilityEngine.test.ts` — Run core logic unit tests

## Push to Your Own GitHub Repository

1. Create a new empty repository on [GitHub](https://github.com/new) (do **not** initialize with README/license).
2. In VS Code's terminal inside this folder, run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Dr.Screening"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

## Java Source Modules
Inside the app, open the **Tech Stack (Java + AI)** sidebar to inspect or download the accompanying Java 21 Maven project (`dr-screening-java-project.zip`) covering JavaFX, Spring Boot REST, ONNX Runtime Java, DJL, OpenCV Java, Grad-CAM XAI, Reliability Monitor, and Multilingual + TTS modules.
