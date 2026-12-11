import type {
  AppSettings,
  AuditProgressState,
  FinalAuditReport,
  ModelProvider,
  ProductContext,
  Stage1VisionOutput,
  Stage2StrategyOutput,
  Stage3CreativeOutput,
  StageExecutionMeta,
  UploadedSlide,
} from '../types/audit';
import {
  parseStrictJson,
  validateStage1Output,
  validateStage2Output,
  validateStage3Output,
} from '../utils/auditValidation';
import { ensureSlideBase64 } from '../utils/imageProcessor';

const GLOBAL_RULES = `
GLOBAL RULES (MANDATORY):
- Be ruthlessly specific to what is literally visible in the uploaded product photos.
- Optimize for fast-scrolling mobile shoppers (assume 75%+ mobile traffic viewing 390px screens).
- Zero generic marketing clichés (ban phrases like "elevate your lifestyle", "game-changer", "high quality", "stunning design").
- Every critique must name a concrete, actionable visual fix a designer or photographer can execute today.
- Return ONLY strictly valid JSON matching the exact schema requested. No markdown fences, no commentary outside JSON.
`.trim();

function buildStage1Prompts(slideCount: number) {
  const systemPrompt = `You are Stage 1 of ListingLens: a forensic e-commerce Vision Extractor.
Your job is to inspect every uploaded product listing image literally and objectively without inventing elements that are not visible.
${GLOBAL_RULES}`;

  const userPrompt = `Inspect all ${slideCount} uploaded product listing slides in exact order (Slide 1 through Slide ${slideCount}).
For each slide, report ONLY what is literally visible: visible text/overlays, mobile readability issues (tiny fonts, low contrast, text crowding, or total absence of mobile-legible benefit callouts), hero framing & subject fill percentage, badge/icon clutter, lighting/figure-ground contrast, and concrete missing visual proof (dimensions, scale, materials, test proof, warranty, ingredients/specs).

Return strictly valid JSON with this exact shape:
{
  "slides": [
    {
      "slideNumber": 1,
      "visibleText": ["string (every readable text string visible on the image; empty array if none)"],
      "mobileReadabilityIssues": ["string (concrete mobile readability problems on a 390px phone screen)"],
      "heroFraming": "string (exact framing assessment, crop tightness, subject scale, dead space)",
      "badgeAndIconClutter": "string (exact count/nature of badges, icons, or lack thereof)",
      "lightingAndContrast": "string (lighting direction, glare, shadows, figure-ground separation)",
      "missingVisualProof": ["string (specific proof points missing from this frame)"]
    }
  ],
  "gallerySummary": "string (2-sentence factual overview of the full ${slideCount}-slide image sequence)"
}`;

  return { systemPrompt, userPrompt };
}

function buildStage2Prompts(vision: Stage1VisionOutput, context: ProductContext) {
  const systemPrompt = `You are Stage 2 of ListingLens: a senior E-Commerce Visual CRO Strategist & Scorer for high-growth Shopify, Amazon, and D2C brands.
You synthesize literal visual evidence with product positioning and price point to score conversion readiness and pinpoint the exact 3 highest-impact conversion killers.
${GLOBAL_RULES}`;

  const userPrompt = `PRODUCT CONTEXT:
- Product Name & Category: ${context.productName}
- Price: ${context.price}
- Platform: ${context.platform}
- Target Buyer: ${context.targetBuyer || 'General mobile-first online shoppers'}

STAGE 1 LITERAL VISION EXTRACTIONS:
${JSON.stringify(vision, null, 2)}

Evaluate this listing gallery strictly for ${context.platform} mobile shoppers deciding whether to pay ${context.price}.
Compute:
1. overallScore (integer 0–100) and a sharp 1-sentence executive verdict naming the core visual strength and primary conversion leak.
2. rubricScores (each integer 0–100): mobileReadability, heroClarity, trustAndProof, benefitHierarchy, visualPolish.
3. topKillers: EXACTLY 3 highest-impact visual conversion killers, ranked #1 to #3. Each must cite exact slide numbers (e.g. "Slide 1" or "Slide 1 & Slide 4"), severity ("Critical" or "High"), a concrete visual diagnosis tied to Stage 1 facts, and a specific revenueImpact explaining why mobile shoppers bounce or hesitate.

Return strictly valid JSON with this exact shape:
{
  "overallScore": 64,
  "verdict": "string (1 crisp executive sentence)",
  "rubricScores": {
    "mobileReadability": 58,
    "heroClarity": 66,
    "trustAndProof": 44,
    "benefitHierarchy": 52,
    "visualPolish": 78
  },
  "topKillers": [
    {
      "title": "string (short, punchy diagnosis title)",
      "slideRef": "string (e.g. Slide 1 & Slide 3)",
      "severity": "Critical",
      "diagnosis": "string (specific visual flaw grounded in what is literally seen)",
      "revenueImpact": "string (concrete effect on mobile add-to-cart or price justification)"
    }
  ]
}`;

  return { systemPrompt, userPrompt };
}

function buildStage3Prompts(
  vision: Stage1VisionOutput,
  strategy: Stage2StrategyOutput,
  context: ProductContext,
  slideCount: number
) {
  const systemPrompt = `You are Stage 3 of ListingLens: an agency Creative Director & Direct-Response CRO Copywriter.
You translate visual audit diagnostics into concrete slide-by-slide critiques, punchy mobile-ready overlay copy rewrites, and designer-ready briefs for the next 3 shots the brand must shoot or design.
${GLOBAL_RULES}`;

  const userPrompt = `PRODUCT CONTEXT:
- Product Name & Category: ${context.productName}
- Price: ${context.price}
- Platform: ${context.platform}
- Target Buyer: ${context.targetBuyer || 'General mobile-first online shoppers'}

STAGE 1 VISION FACTS:
${JSON.stringify(vision, null, 2)}

STAGE 2 CRO STRATEGY & KILLERS:
${JSON.stringify(strategy, null, 2)}

Produce:
1. slideBreakdowns: EXACTLY ${slideCount} items (one for each slide 1..${slideCount}), each with:
   - slideNumber (1..${slideCount})
   - whatWorks: exactly 2 specific visual strengths observed on that slide
   - whatHurts: exactly 2 specific conversion-hurting visual flaws on that slide
   - overlayCopyRewrite: { headline (3-7 punchy words, mobile-legible), subheadline (8-16 specific words) } designed to be placed directly on that slide
2. nextShotsToCreate: EXACTLY 3 new high-converting infographic or lifestyle shot briefs a designer/photographer can execute immediately, each with:
   - shotTitle
   - concept
   - exactHeadline
   - subtext
   - visualLayout (explicit zone-by-zone layout spec: top/center/bottom, callout pointers, contrast treatment)
   - whyItConverts (ties directly back to buyer objections at ${context.price} on ${context.platform})

Return strictly valid JSON with this exact shape:
{
  "slideBreakdowns": [
    {
      "slideNumber": 1,
      "whatWorks": ["string", "string"],
      "whatHurts": ["string", "string"],
      "overlayCopyRewrite": {
        "headline": "string",
        "subheadline": "string"
      }
    }
  ],
  "nextShotsToCreate": [
    {
      "shotTitle": "string",
      "concept": "string",
      "exactHeadline": "string",
      "subtext": "string",
      "visualLayout": "string",
      "whyItConverts": "string"
    }
  ]
}`;

  return { systemPrompt, userPrompt };
}

interface StageApiResponse {
  rawText: string;
  actualProvider: ModelProvider;
  actualModel: string;
  latencyMs: number;
  usedFallback: boolean;
  fallbackReason?: string;
  error?: string;
}

async function callStageEndpoint(body: Record<string, unknown>, timeoutMs = 75000): Promise<StageApiResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/audit/stage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => ({}))) as StageApiResponse;
    if (!res.ok) {
      throw new Error(data.error || `Stage request failed with status ${res.status}.`);
    }
    return data;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Stage request timed out. Please retry or switch to a faster model.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function executeValidatedStage<T>(params: {
  stage: 1 | 2 | 3;
  stageLabel: 'Vision' | 'Strategy' | 'Copy';
  provider: ModelProvider;
  model: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
  userPrompt: string;
  images?: Array<{ base64Data: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' }>;
  settings: AppSettings;
  validator: (parsed: unknown) => T;
}): Promise<{ data: T; meta: StageExecutionMeta }> {
  const { stage, stageLabel, provider, model, temperature, maxTokens, systemPrompt, userPrompt, images, settings, validator } = params;
  const apiKeyOverride = settings.keys[provider]?.trim() || undefined;
  const geminiOverrideKey = settings.keys.gemini?.trim() || undefined;

  const response = await callStageEndpoint({
    stage,
    provider,
    model,
    temperature,
    maxTokens,
    systemPrompt,
    userPrompt,
    images,
    apiKeyOverride,
    geminiOverrideKey,
  });

  try {
    const parsed = parseStrictJson<unknown>(response.rawText);
    const validated = validator(parsed);
    return {
      data: validated,
      meta: {
        stage,
        stageLabel,
        requestedProvider: provider,
        requestedModel: model,
        actualProvider: response.actualProvider,
        actualModel: response.actualModel,
        latencyMs: response.latencyMs,
        usedFallback: response.usedFallback,
        fallbackReason: response.fallbackReason,
      },
    };
  } catch (parseErr) {
    // If an external provider returned malformed JSON, automatically retry once via built-in Gemini default
    if (response.actualProvider !== 'gemini') {
      const fallbackModel = stage === 1 ? 'gemini-2.5-flash' : 'gemini-2.5-pro';
      const fallbackRes = await callStageEndpoint({
        stage,
        provider: 'gemini',
        model: fallbackModel,
        temperature: Math.min(temperature, 0.2),
        maxTokens,
        systemPrompt,
        userPrompt,
        images,
        apiKeyOverride: geminiOverrideKey,
        geminiOverrideKey,
      });
      const parsedFallback = parseStrictJson<unknown>(fallbackRes.rawText);
      const validatedFallback = validator(parsedFallback);
      const reasonMsg = parseErr instanceof Error ? parseErr.message : 'Malformed JSON';
      return {
        data: validatedFallback,
        meta: {
          stage,
          stageLabel,
          requestedProvider: provider,
          requestedModel: model,
          actualProvider: fallbackRes.actualProvider,
          actualModel: fallbackRes.actualModel,
          latencyMs: response.latencyMs + fallbackRes.latencyMs,
          usedFallback: true,
          fallbackReason: `Stage ${stage} (${stageLabel}): ${provider}/${model} returned invalid JSON (${reasonMsg.slice(0, 90)}) — fell back to built-in ${fallbackRes.actualModel}.`,
        },
      };
    }
    throw parseErr;
  }
}

export async function runVisualCroAuditPipeline(params: {
  slides: UploadedSlide[];
  productContext: ProductContext;
  settings: AppSettings;
  onProgress: (state: AuditProgressState) => void;
}): Promise<FinalAuditReport> {
  const { productContext, settings, onProgress } = params;
  const totalStart = Date.now();

  // Ensure every slide (including any sample public images) has compressed JPEG base64 ready
  const preparedSlides = await Promise.all(params.slides.map((s) => ensureSlideBase64(s)));
  const imagePayload = preparedSlides.map((s) => ({
    base64Data: s.base64Data,
    mimeType: s.mimeType,
  }));

  const progress: AuditProgressState = {
    isRunning: true,
    activeStage: 1,
    stages: {
      1: {
        status: 'running',
        model: settings.models.stage1.model,
        provider: settings.models.stage1.provider,
      },
      2: {
        status: 'idle',
        model: settings.models.stage2.model,
        provider: settings.models.stage2.provider,
      },
      3: {
        status: 'idle',
        model: settings.models.stage3.model,
        provider: settings.models.stage3.provider,
      },
    },
  };
  onProgress(structuredClone(progress));

  // STAGE 1: VISION EXTRACTOR
  let stage1Result: { data: Stage1VisionOutput; meta: StageExecutionMeta };
  try {
    const s1Prompts = buildStage1Prompts(preparedSlides.length);
    stage1Result = await executeValidatedStage({
      stage: 1,
      stageLabel: 'Vision',
      provider: settings.models.stage1.provider,
      model: settings.models.stage1.model,
      temperature: settings.models.stage1.temperature,
      maxTokens: settings.models.stage1.maxTokens,
      systemPrompt: s1Prompts.systemPrompt,
      userPrompt: s1Prompts.userPrompt,
      images: imagePayload,
      settings,
      validator: (d) => validateStage1Output(d, preparedSlides.length),
    });

    progress.stages[1] = {
      status: 'completed',
      model: stage1Result.meta.actualModel,
      provider: stage1Result.meta.actualProvider,
      latencyMs: stage1Result.meta.latencyMs,
      usedFallback: stage1Result.meta.usedFallback,
    };
    progress.activeStage = 2;
    progress.stages[2].status = 'running';
    onProgress(structuredClone(progress));
  } catch (err) {
    progress.isRunning = false;
    progress.stages[1].status = 'error';
    onProgress(structuredClone(progress));
    throw err;
  }

  // STAGE 2: CRO STRATEGIST & SCORER
  let stage2Result: { data: Stage2StrategyOutput; meta: StageExecutionMeta };
  try {
    const s2Prompts = buildStage2Prompts(stage1Result.data, productContext);
    stage2Result = await executeValidatedStage({
      stage: 2,
      stageLabel: 'Strategy',
      provider: settings.models.stage2.provider,
      model: settings.models.stage2.model,
      temperature: settings.models.stage2.temperature,
      maxTokens: settings.models.stage2.maxTokens,
      systemPrompt: s2Prompts.systemPrompt,
      userPrompt: s2Prompts.userPrompt,
      settings,
      validator: (d) => validateStage2Output(d),
    });

    progress.stages[2] = {
      status: 'completed',
      model: stage2Result.meta.actualModel,
      provider: stage2Result.meta.actualProvider,
      latencyMs: stage2Result.meta.latencyMs,
      usedFallback: stage2Result.meta.usedFallback,
    };
    progress.activeStage = 3;
    progress.stages[3].status = 'running';
    onProgress(structuredClone(progress));
  } catch (err) {
    progress.isRunning = false;
    progress.stages[2].status = 'error';
    onProgress(structuredClone(progress));
    throw err;
  }

  // STAGE 3: CREATIVE DIRECTOR & COPYWRITER
  let stage3Result: { data: Stage3CreativeOutput; meta: StageExecutionMeta };
  try {
    const s3Prompts = buildStage3Prompts(
      stage1Result.data,
      stage2Result.data,
      productContext,
      preparedSlides.length
    );
    stage3Result = await executeValidatedStage({
      stage: 3,
      stageLabel: 'Copy',
      provider: settings.models.stage3.provider,
      model: settings.models.stage3.model,
      temperature: settings.models.stage3.temperature,
      maxTokens: settings.models.stage3.maxTokens,
      systemPrompt: s3Prompts.systemPrompt,
      userPrompt: s3Prompts.userPrompt,
      settings,
      validator: (d) => validateStage3Output(d, preparedSlides.length),
    });

    progress.stages[3] = {
      status: 'completed',
      model: stage3Result.meta.actualModel,
      provider: stage3Result.meta.actualProvider,
      latencyMs: stage3Result.meta.latencyMs,
      usedFallback: stage3Result.meta.usedFallback,
    };
    progress.isRunning = false;
    progress.activeStage = null;
    onProgress(structuredClone(progress));
  } catch (err) {
    progress.isRunning = false;
    progress.stages[3].status = 'error';
    onProgress(structuredClone(progress));
    throw err;
  }

  const stageMetas = [stage1Result.meta, stage2Result.meta, stage3Result.meta];
  const fallbackNotices = stageMetas
    .filter((m) => m.usedFallback && m.fallbackReason)
    .map((m) => m.fallbackReason as string);

  return {
    id: `audit-${Date.now()}`,
    createdAt: new Date().toISOString(),
    isSample: false,
    productContext: { ...productContext },
    slides: preparedSlides.map((s, idx) => ({
      slideNumber: idx + 1,
      name: s.name,
      previewUrl: s.previewUrl,
    })),
    vision: stage1Result.data,
    strategy: stage2Result.data,
    creative: stage3Result.data,
    execution: {
      stages: stageMetas,
      totalLatencyMs: Date.now() - totalStart,
      fallbackNotices,
    },
  };
}
