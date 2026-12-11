import { GoogleGenAI, type GenerateContentResponse } from '@google/genai';
import type { ProviderRequest, ProviderResponse } from './types';

function isGemini4Model(model: string): boolean {
  return model.trim().toLowerCase().startsWith('gemini-4-');
}

export async function runGeminiStage(req: ProviderRequest): Promise<ProviderResponse> {
  const apiKey = (req.apiKey && req.apiKey.trim()) || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'No Gemini API key configured. Please add GEMINI_API_KEY in Settings > Secrets or provide an optional override in Settings & Models.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const parts: Array<
    | { inlineData: { mimeType: string; data: string } }
    | { text: string }
  > = [];

  if (req.images && req.images.length > 0) {
    req.images.forEach((img, index) => {
      parts.push({ text: `--- SLIDE ${index + 1} ---` });
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.base64Data,
        },
      });
    });
  }

  parts.push({ text: req.userPrompt });

  const config: Record<string, unknown> = {
    systemInstruction: req.systemPrompt,
    responseMimeType: 'application/json',
  };

  // Gemini 4 models reject legacy sampling parameters like temperature
  if (!isGemini4Model(req.model)) {
    config.temperature = req.temperature;
    config.maxOutputTokens = req.maxTokens;
  }

  const timeoutMs = req.timeoutMs ?? 60000;
  const response = await Promise.race<GenerateContentResponse>([
    ai.models.generateContent({
      model: req.model,
      contents: { parts },
      config,
    }),
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`Gemini request timed out after ${Math.round(timeoutMs / 1000)}s.`)), timeoutMs);
    }),
  ]);

  const text = response.text;
  if (!text || !text.trim()) {
    throw new Error(`Gemini model "${req.model}" returned an empty response.`);
  }

  return {
    text: text.trim(),
    model: req.model,
  };
}
