export type ModelProvider = 'gemini' | 'openai' | 'anthropic' | 'openrouter';

export type PipelinePreset = 'auto_gemini' | 'best_of_breed' | 'custom';

export type PlatformType = 'Shopify' | 'Amazon' | 'D2C';

export interface StageModelSetting {
  provider: ModelProvider;
  model: string;
  temperature: number;
  maxTokens: number;
}

export interface ModelConfig {
  preset: PipelinePreset;
  stage1: StageModelSetting;
  stage2: StageModelSetting;
  stage3: StageModelSetting;
}

export interface ProviderKeys {
  gemini: string;
  openai: string;
  anthropic: string;
  openrouter: string;
}

export interface BrandingConfig {
  paymentUrl: string;
  agencyName: string;
  reportFooterNote: string;
}

export interface AppSettings {
  models: ModelConfig;
  keys: ProviderKeys;
  branding: BrandingConfig;
}

export interface UploadedSlide {
  id: string;
  name: string;
  previewUrl: string;
  base64Data: string; // Raw base64 without data: prefix; may be empty for preloaded public sample images until converted
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  width: number;
  height: number;
  sizeBytes: number;
}

export interface ProductContext {
  productName: string;
  price: string;
  platform: PlatformType;
  targetBuyer: string;
}

/* ================================================================
   STAGE 1 — VISION EXTRACTOR OUTPUT
   ================================================================ */
export interface SlideVisualObservation {
  slideNumber: number;
  visibleText: string[];
  mobileReadabilityIssues: string[];
  heroFraming: string;
  badgeAndIconClutter: string;
  lightingAndContrast: string;
  missingVisualProof: string[];
}

export interface Stage1VisionOutput {
  slides: SlideVisualObservation[];
  gallerySummary: string;
}

/* ================================================================
   STAGE 2 — CRO STRATEGIST & SCORER OUTPUT
   ================================================================ */
export interface RubricScores {
  mobileReadability: number;
  heroClarity: number;
  trustAndProof: number;
  benefitHierarchy: number;
  visualPolish: number;
}

export interface ConversionKiller {
  title: string;
  slideRef: string;
  severity: 'Critical' | 'High';
  diagnosis: string;
  revenueImpact: string;
}

export interface Stage2StrategyOutput {
  overallScore: number;
  verdict: string;
  rubricScores: RubricScores;
  topKillers: ConversionKiller[];
}

/* ================================================================
   STAGE 3 — CREATIVE DIRECTOR & COPYWRITER OUTPUT
   ================================================================ */
export interface OverlayCopyRewrite {
  headline: string;
  subheadline: string;
}

export interface SlideBreakdownItem {
  slideNumber: number;
  whatWorks: string[];
  whatHurts: string[];
  overlayCopyRewrite: OverlayCopyRewrite;
}

export interface NextShotBrief {
  shotTitle: string;
  concept: string;
  exactHeadline: string;
  subtext: string;
  visualLayout: string;
  whyItConverts: string;
}

export interface Stage3CreativeOutput {
  slideBreakdowns: SlideBreakdownItem[];
  nextShotsToCreate: NextShotBrief[];
}

/* ================================================================
   FINAL ASSEMBLED AUDIT REPORT
   ================================================================ */
export interface StageExecutionMeta {
  stage: 1 | 2 | 3;
  stageLabel: 'Vision' | 'Strategy' | 'Copy';
  requestedProvider: ModelProvider;
  requestedModel: string;
  actualProvider: ModelProvider;
  actualModel: string;
  latencyMs: number;
  usedFallback: boolean;
  fallbackReason?: string;
}

export interface FinalAuditReport {
  id: string;
  createdAt: string;
  isSample?: boolean;
  productContext: ProductContext;
  slides: Array<{
    slideNumber: number;
    name: string;
    previewUrl: string;
  }>;
  vision: Stage1VisionOutput;
  strategy: Stage2StrategyOutput;
  creative: Stage3CreativeOutput;
  execution: {
    stages: StageExecutionMeta[];
    totalLatencyMs: number;
    fallbackNotices: string[];
  };
}

export type StageRunStatus = 'idle' | 'running' | 'completed' | 'error';

export interface AuditProgressState {
  isRunning: boolean;
  activeStage: 1 | 2 | 3 | null;
  stages: {
    1: { status: StageRunStatus; model: string; provider: ModelProvider; latencyMs?: number; usedFallback?: boolean };
    2: { status: StageRunStatus; model: string; provider: ModelProvider; latencyMs?: number; usedFallback?: boolean };
    3: { status: StageRunStatus; model: string; provider: ModelProvider; latencyMs?: number; usedFallback?: boolean };
  };
}

export const DEFAULT_PAYMENT_URL = 'https://buy.stripe.com/your-founding-pass-link';

export const PRESET_CONFIGS: Record<Exclude<PipelinePreset, 'custom'>, Omit<ModelConfig, 'preset'>> = {
  auto_gemini: {
    stage1: {
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      temperature: 0.1,
      maxTokens: 1500,
    },
    stage2: {
      provider: 'gemini',
      model: 'gemini-2.5-pro',
      temperature: 0.3,
      maxTokens: 2000,
    },
    stage3: {
      provider: 'gemini',
      model: 'gemini-2.5-pro',
      temperature: 0.7,
      maxTokens: 2500,
    },
  },
  best_of_breed: {
    stage1: {
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      temperature: 0.1,
      maxTokens: 1500,
    },
    stage2: {
      provider: 'anthropic',
      model: 'claude-3-7-sonnet-20250219',
      temperature: 0.3,
      maxTokens: 2000,
    },
    stage3: {
      provider: 'openai',
      model: 'gpt-4o',
      temperature: 0.7,
      maxTokens: 2500,
    },
  },
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  models: {
    preset: 'auto_gemini',
    ...PRESET_CONFIGS.auto_gemini,
  },
  keys: {
    gemini: '',
    openai: '',
    anthropic: '',
    openrouter: '',
  },
  branding: {
    paymentUrl: DEFAULT_PAYMENT_URL,
    agencyName: 'ListingLens CRO Studio',
    reportFooterNote: 'Confidential Visual CRO Audit — Prepared with ListingLens Multi-Model Engine',
  },
};

export const PROVIDER_MODEL_OPTIONS: Record<ModelProvider, string[]> = {
  gemini: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-4-hydrogen'],
  openai: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
  anthropic: ['claude-3-7-sonnet-20250219', 'claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022'],
  openrouter: ['google/gemini-2.5-flash', 'anthropic/claude-3.7-sonnet', 'openai/gpt-4o'],
};
