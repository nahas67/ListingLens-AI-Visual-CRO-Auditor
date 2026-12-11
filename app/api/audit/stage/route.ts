import { NextRequest, NextResponse } from 'next/server';
import { runGeminiStage } from '@/src/services/providers/geminiProvider';
import { runOpenAIStage } from '@/src/services/providers/openaiProvider';
import { runAnthropicStage } from '@/src/services/providers/anthropicProvider';
import { runOpenRouterStage } from '@/src/services/providers/openrouterProvider';
import type { ProviderImageInput, ProviderRequest } from '@/src/services/providers/types';
import type { ModelProvider } from '@/src/types/audit';

const ALLOWED_PROVIDERS = new Set<ModelProvider>(['gemini', 'openai', 'anthropic', 'openrouter']);
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SAFE_MODEL_REGEX = /^[a-zA-Z0-9._:/-]{2,120}$/;

function getFallbackGeminiModel(stage: 1 | 2 | 3): string {
  return stage === 1 ? 'gemini-2.5-flash' : 'gemini-2.5-pro';
}

function getSecondaryGeminiFallback(model: string): string {
  // If a requested Gemini model (e.g. gemini-2.5-pro) hits 404/quota, try gemini-2.5-flash or gemini-4-hydrogen
  if (model === 'gemini-2.5-pro') return 'gemini-2.5-flash';
  return 'gemini-4-hydrogen';
}

async function dispatchProvider(provider: ModelProvider, req: ProviderRequest) {
  switch (provider) {
    case 'gemini':
      return runGeminiStage(req);
    case 'openai':
      return runOpenAIStage(req);
    case 'anthropic':
      return runAnthropicStage(req);
    case 'openrouter':
      return runOpenRouterStage(req);
  }
}

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request payload.' }, { status: 400 });
  }

  if (!payload || typeof payload !== 'object') {
    return NextResponse.json({ error: 'Request body must be a JSON object.' }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const stage = body.stage;
  if (stage !== 1 && stage !== 2 && stage !== 3) {
    return NextResponse.json({ error: 'Invalid pipeline stage. Must be 1, 2, or 3.' }, { status: 400 });
  }

  const provider = body.provider as ModelProvider;
  if (!ALLOWED_PROVIDERS.has(provider)) {
    return NextResponse.json({ error: 'Unsupported AI provider requested.' }, { status: 400 });
  }

  const model = typeof body.model === 'string' ? body.model.trim() : '';
  if (!SAFE_MODEL_REGEX.test(model)) {
    return NextResponse.json({ error: 'Invalid model identifier format.' }, { status: 400 });
  }

  const systemPrompt = typeof body.systemPrompt === 'string' ? body.systemPrompt.trim() : '';
  const userPrompt = typeof body.userPrompt === 'string' ? body.userPrompt.trim() : '';
  if (!systemPrompt || !userPrompt) {
    return NextResponse.json({ error: 'System prompt and user prompt are required.' }, { status: 400 });
  }

  const rawTemp = typeof body.temperature === 'number' ? body.temperature : 0.3;
  const temperature = Math.max(0, Math.min(1, Number.isFinite(rawTemp) ? rawTemp : 0.3));

  const rawMaxTokens = typeof body.maxTokens === 'number' ? body.maxTokens : 2000;
  const maxTokens = Math.max(256, Math.min(8192, Math.round(Number.isFinite(rawMaxTokens) ? rawMaxTokens : 2000)));

  const apiKeyOverride = typeof body.apiKeyOverride === 'string' ? body.apiKeyOverride.trim() : undefined;
  const geminiOverrideKey = typeof body.geminiOverrideKey === 'string' ? body.geminiOverrideKey.trim() : undefined;

  let images: ProviderImageInput[] | undefined;
  if (Array.isArray(body.images)) {
    if (body.images.length > 6) {
      return NextResponse.json({ error: 'Maximum of 6 images allowed per audit.' }, { status: 400 });
    }
    images = [];
    for (const item of body.images) {
      if (!item || typeof item !== 'object') {
        return NextResponse.json({ error: 'Malformed image item in request.' }, { status: 400 });
      }
      const imgObj = item as Record<string, unknown>;
      const mimeType = typeof imgObj.mimeType === 'string' ? imgObj.mimeType : '';
      const base64Data = typeof imgObj.base64Data === 'string' ? imgObj.base64Data : '';
      if (!ALLOWED_MIMES.has(mimeType) || base64Data.length < 16 || base64Data.length > 10_000_000) {
        return NextResponse.json({ error: 'Invalid image payload or unsupported MIME type.' }, { status: 400 });
      }
      images.push({
        mimeType: mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
        base64Data,
      });
    }
  }

  const startedAt = Date.now();
  const providerRequest: ProviderRequest = {
    model,
    systemPrompt,
    userPrompt,
    images,
    temperature,
    maxTokens,
    apiKey: apiKeyOverride,
    timeoutMs: 65000,
  };

  try {
    const result = await dispatchProvider(provider, providerRequest);
    return NextResponse.json({
      rawText: result.text,
      actualProvider: provider,
      actualModel: result.model,
      latencyMs: Date.now() - startedAt,
      usedFallback: false,
    });
  } catch (primaryErr) {
    const primaryReason = primaryErr instanceof Error ? primaryErr.message : 'External provider error';

    // Automatic fallback to built-in Gemini default when an external provider fails, hits CORS, or lacks an API key
    const fallbackModel =
      provider === 'gemini'
        ? getSecondaryGeminiFallback(model)
        : getFallbackGeminiModel(stage);

    try {
      const fallbackStart = Date.now();
      const fallbackResult = await runGeminiStage({
        ...providerRequest,
        model: fallbackModel,
        apiKey: geminiOverrideKey || undefined,
      });
      const stageName = stage === 1 ? 'Vision' : stage === 2 ? 'Strategy' : 'Copy';
      return NextResponse.json({
        rawText: fallbackResult.text,
        actualProvider: 'gemini' as ModelProvider,
        actualModel: fallbackResult.model,
        latencyMs: Date.now() - fallbackStart,
        usedFallback: true,
        fallbackReason: `Stage ${stage} (${stageName}): ${provider}/${model} unavailable (${primaryReason.slice(0, 120)}) — fell back to built-in ${fallbackModel}.`,
      });
    } catch (fallbackErr) {
      const fallbackMsg = fallbackErr instanceof Error ? fallbackErr.message : 'Built-in Gemini fallback failed';
      return NextResponse.json(
        {
          error: `Stage ${stage} failed on ${provider}/${model} (${primaryReason}) and built-in fallback (${fallbackMsg}). Please check your API key configuration or try again shortly.`,
        },
        { status: 502 }
      );
    }
  }
}
