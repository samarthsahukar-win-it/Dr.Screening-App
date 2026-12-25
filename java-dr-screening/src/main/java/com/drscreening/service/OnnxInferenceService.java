package com.drscreening.service;

import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtException;
import ai.onnxruntime.OrtSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.awt.image.BufferedImage;
import java.nio.FloatBuffer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collections;

/**
 * Optional ONNX Runtime Java inference engine.
 * Loads an exported diabetic retinopathy CNN (.onnx) inside the JVM when DR_ONNX_MODEL_PATH is set.
 * Safe no-op when no model file is configured.
 */
@Service
public class OnnxInferenceService {

    @Value("${drscreening.onnx.model-path:}")
    private String configuredModelPath;

    public boolean isModelAvailable() {
        return configuredModelPath != null
            && !configuredModelPath.isBlank()
            && Files.isRegularFile(Path.of(configuredModelPath));
    }

    /**
     * Converts a 224x224 BufferedImage to normalized NCHW tensor and runs ONNX Runtime inference.
     * @return raw score (0..100) for POSSIBLE_DR_SIGNS
     */
    public int predictRawScore(BufferedImage image224) throws OrtException {
        if (!isModelAvailable()) {
            throw new IllegalStateException("No ONNX model file configured at DR_ONNX_MODEL_PATH.");
        }

        float[] chw = toNormalizedChwTensor(image224);
        try (OrtEnvironment env = OrtEnvironment.getEnvironment();
             OrtSession session = env.createSession(configuredModelPath, new OrtSession.SessionOptions());
             OnnxTensor input = OnnxTensor.createTensor(env, FloatBuffer.wrap(chw), new long[]{1, 3, 224, 224});
             OrtSession.Result output = session.run(
                 Collections.singletonMap(session.getInputNames().iterator().next(), input))) {

            float[][] logits = (float[][]) output.get(0).getValue();
            double max = Math.max(logits[0][0], logits[0][1]);
            double e0 = Math.exp(logits[0][0] - max);
            double e1 = Math.exp(logits[0][1] - max);
            double probDr = e1 / (e0 + e1);
            return (int) Math.max(1, Math.min(99, Math.round(probDr * 100.0)));
        }
    }

    private float[] toNormalizedChwTensor(BufferedImage img) {
        int size = 224;
        int channelLen = size * size;
        float[] tensor = new float[3 * channelLen];
        float[] mean = {0.485f, 0.456f, 0.406f};
        float[] std = {0.229f, 0.224f, 0.225f};

        for (int y = 0; y < size; y++) {
            for (int x = 0; x < size; x++) {
                int rgb = img.getRGB(x, y);
                int idx = y * size + x;
                tensor[idx] = (((rgb >> 16) & 0xFF) / 255f - mean[0]) / std[0];
                tensor[channelLen + idx] = (((rgb >> 8) & 0xFF) / 255f - mean[1]) / std[1];
                tensor[2 * channelLen + idx] = ((rgb & 0xFF) / 255f - mean[2]) / std[2];
            }
        }
        return tensor;
    }
}
