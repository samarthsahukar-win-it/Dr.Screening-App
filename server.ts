import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTtsAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      service: 'Dr.Screening Screening Backend',
      status: 'ok',
      aiConfigured: Boolean(getAiClient()),
    });
  });

  app.post('/api/tts', async (req, res) => {
    const ttsAi = getTtsAiClient();
    if (!ttsAi) {
      res.status(503).json({
        error: 'Natural voice generation requires GEMINI_API_KEY in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const { text, languageName } = req.body ?? {};
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      res.status(400).json({ error: 'Text to speak is required.' });
      return;
    }

    const langLabel =
      typeof languageName === 'string' && languageName.trim()
        ? languageName.trim()
        : 'English';

    try {
      let response;
      let lastErr: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          response = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: text.trim().slice(0, 1200),
                    speechMetadata: {
                      style: `Warm, calm, caring community health worker speaking naturally and clearly in ${langLabel} at an unhurried, easy-to-understand pace.`,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          });
          break;
        } catch (attemptErr) {
          lastErr = attemptErr;
          const msg = attemptErr instanceof Error ? attemptErr.message : '';
          if (attempt === 0 && (msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429'))) {
            await new Promise((r) => setTimeout(r, 1000));
            continue;
          }
          throw attemptErr;
        }
      }

      if (!response) {
        throw lastErr ?? new Error('No audio returned from speech model.');
      }

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inlineData?.data) {
        res.status(502).json({
          error: 'No audio stream returned by speech generator.',
          code: 'EMPTY_AUDIO',
        });
        return;
      }

      res.json({
        audioBase64: inlineData.data,
        mimeType: inlineData.mimeType || 'audio/wav',
      });
    } catch (err) {
      let message = err instanceof Error ? err.message : 'Speech synthesis failed';
      try {
        const parsedErr = JSON.parse(message);
        if (parsedErr?.error?.message) {
          message = parsedErr.error.message;
        }
      } catch {
        // Keep plain error message
      }
      res.status(502).json({
        error: `Voice synthesis error: ${message}`,
        code: 'TTS_UPSTREAM_ERROR',
      });
    }
  });

  app.post('/api/screen', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in environment secrets. Add GEMINI_API_KEY in Settings > Secrets, or load a pre-recorded research benchmark case.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const { imageBase64, mimeType, qualityMetrics, perturbedImages } = req.body ?? {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Base64 retinal image data is required.' });
      return;
    }

    try {
      const cleanMime = typeof mimeType === 'string' && mimeType.startsWith('image/')
        ? mimeType
        : 'image/jpeg';

      const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [
        {
          inlineData: {
            mimeType: cleanMime,
            data: imageBase64.replace(/^data:image\/\w+;base64,/, ''),
          },
        },
      ];

      if (Array.isArray(perturbedImages)) {
        for (const p of perturbedImages.slice(0, 3)) {
          if (p && typeof p.dataUrl === 'string') {
            parts.push({
              inlineData: {
                mimeType: 'image/jpeg',
                data: p.dataUrl.replace(/^data:image\/\w+;base64,/, ''),
              },
            });
          }
        }
      }

      const metricSummary = qualityMetrics
        ? `Measured OpenCV-equivalent metrics: sharpness=${qualityMetrics.sharpnessScore}/100, brightness=${qualityMetrics.brightnessMean}/255, contrastStd=${qualityMetrics.contrastStd}, coverage=${qualityMetrics.fundusCoverageRatio}.`
        : '';

      parts.push({
        text: `You are an educational computer-vision research prototype inspecting retinal/fundus images for diabetic retinopathy screening patterns.
CRITICAL SAFETY RULES:
- Never claim to diagnose a patient. You are NOT a doctor.
- Provide a raw screening model score (0 to 100) reflecting how strongly visual patterns resemble possible DR signs (e.g., microaneurysm-like dots, hard exudate clusters, hemorrhages) vs no apparent signs.
- Image 1 is the original fundus image. Images 2, 3, and 4 (if provided) are controlled self-challenge perturbations (brightness shift, contrast shift, center crop).
- Estimate rawScore for the base image and each perturbation honestly. If the image is blurry, dark, hazy, or contains strong glare artifacts, reflect instability across the perturbed scores and region shifts!
- Provide 2 to 3 normalized focal regions (x, y in [0.15, 0.85], radius in [0.10, 0.22], weight in [0.3, 0.98]) indicating which image regions influenced the model output (Grad-CAM proxy).
${metricSummary}`,
      });

      let response;
      let lastErr: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: { parts },
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  predictedClass: {
                    type: Type.STRING,
                    description: 'Must be either NO_APPARENT_SIGNS or POSSIBLE_DR_SIGNS',
                  },
                  rawModelScore: {
                    type: Type.NUMBER,
                    description: 'Raw model score from 0 to 100 favoring POSSIBLE_DR_SIGNS if >=50, or confidence in selected class',
                  },
                  visualObservations: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '2-3 objective visual observations about image clarity, disc, vessels, or spot/exudate-like patterns (never a diagnosis)',
                  },
                  gradCamRegions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        radius: { type: Type.NUMBER },
                        weight: { type: Type.NUMBER },
                        note: { type: Type.STRING },
                      },
                    },
                  },
                  perturbationScores: {
                    type: Type.OBJECT,
                    properties: {
                      brightnessScore: { type: Type.NUMBER },
                      contrastScore: { type: Type.NUMBER },
                      cropScore: { type: Type.NUMBER },
                      regionShiftMagnitude: {
                        type: Type.NUMBER,
                        description: '0.0 (completely stable focus) to 0.45 (focus drifted wildly across perturbations)',
                      },
                    },
                  },
                },
              },
            },
          });
          break;
        } catch (attemptErr) {
          lastErr = attemptErr;
          const msg = attemptErr instanceof Error ? attemptErr.message : '';
          if (attempt === 0 && (msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429'))) {
            await new Promise((r) => setTimeout(r, 1200));
            continue;
          }
          throw attemptErr;
        }
      }

      if (!response) {
        throw lastErr ?? new Error('No response received from AI service.');
      }

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      let message = err instanceof Error ? err.message : 'Unknown inference error';
      try {
        const parsedErr = JSON.parse(message);
        if (parsedErr?.error?.message) {
          message = parsedErr.error.message;
        }
      } catch {
        // Keep original plain string message
      }
      res.status(502).json({
        error: `AI inference request failed: ${message}`,
        code: 'UPSTREAM_INFERENCE_ERROR',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dr.Screening server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Dr.Screening server:', err);
  process.exit(1);
});
