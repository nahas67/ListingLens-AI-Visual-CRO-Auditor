import type {
  ConversionKiller,
  FinalAuditReport,
  ModelConfig,
  NextShotBrief,
  ProductContext,
  SlideBreakdownItem,
  SlideVisualObservation,
  Stage1VisionOutput,
  Stage2StrategyOutput,
  Stage3CreativeOutput,
  UploadedSlide,
} from '../types/audit';

export function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }

  // Fallback: extract the outermost JSON object if the model added prose before/after
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1).trim();
  }

  return trimmed;
}

export function parseStrictJson<T>(raw: string): T {
  const cleaned = stripCodeFences(raw);
  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown JSON parse error';
    throw new Error(`Malformed JSON output from model: ${message}`);
  }
}

function clampScore(value: unknown, fallback = 50): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function toStringArray(value: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(value)) return fallback;
  const cleaned = value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
  return cleaned.length > 0 ? cleaned : fallback;
}

function toNonEmptyString(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return fallback;
}

export function validateStage1Output(data: unknown, expectedSlides: number): Stage1VisionOutput {
  if (!data || typeof data !== 'object') {
    throw new Error('Stage 1 output must be a JSON object.');
  }
  const obj = data as Record<string, unknown>;
  const rawSlides = Array.isArray(obj.slides) ? obj.slides : [];
  if (rawSlides.length === 0) {
    throw new Error('Stage 1 output did not include slide observations.');
  }

  const slides: SlideVisualObservation[] = [];
  for (let i = 0; i < Math.max(expectedSlides, rawSlides.length); i++) {
    const item = (rawSlides[i] ?? {}) as Record<string, unknown>;
    if (i >= expectedSlides && !rawSlides[i]) break;
    slides.push({
      slideNumber: typeof item.slideNumber === 'number' ? item.slideNumber : i + 1,
      visibleText: toStringArray(item.visibleText, []),
      mobileReadabilityIssues: toStringArray(item.mobileReadabilityIssues, [
        'No scannable mobile text overlay present to communicate key benefit at thumb-scroll speed.',
      ]),
      heroFraming: toNonEmptyString(item.heroFraming, 'Standard centered product framing.'),
      badgeAndIconClutter: toNonEmptyString(
        item.badgeAndIconClutter,
        'No competing badges or graphic clutter detected.'
      ),
      lightingAndContrast: toNonEmptyString(
        item.lightingAndContrast,
        'Even commercial lighting with moderate subject contrast.'
      ),
      missingVisualProof: toStringArray(item.missingVisualProof, [
        'Missing measurable product proof or scale reference.',
      ]),
    });
  }

  return {
    slides: slides.slice(0, expectedSlides),
    gallerySummary: toNonEmptyString(
      obj.gallerySummary,
      'Visual extraction completed across all uploaded listing slides.'
    ),
  };
}

export function validateStage2Output(data: unknown): Stage2StrategyOutput {
  if (!data || typeof data !== 'object') {
    throw new Error('Stage 2 output must be a JSON object.');
  }
  const obj = data as Record<string, unknown>;
  const rubric = (obj.rubricScores ?? {}) as Record<string, unknown>;

  const rubricScores = {
    mobileReadability: clampScore(rubric.mobileReadability, 55),
    heroClarity: clampScore(rubric.heroClarity, 60),
    trustAndProof: clampScore(rubric.trustAndProof, 45),
    benefitHierarchy: clampScore(rubric.benefitHierarchy, 50),
    visualPolish: clampScore(rubric.visualPolish, 65),
  };

  const computedAverage = Math.round(
    (rubricScores.mobileReadability +
      rubricScores.heroClarity +
      rubricScores.trustAndProof +
      rubricScores.benefitHierarchy +
      rubricScores.visualPolish) /
      5
  );

  const rawKillers = Array.isArray(obj.topKillers) ? obj.topKillers : [];
  if (rawKillers.length === 0) {
    throw new Error('Stage 2 output did not include topKillers.');
  }

  const topKillers: ConversionKiller[] = rawKillers.slice(0, 3).map((k, idx) => {
    const item = (k ?? {}) as Record<string, unknown>;
    const sev = item.severity === 'Critical' || item.severity === 'High' ? item.severity : idx === 0 ? 'Critical' : 'High';
    return {
      title: toNonEmptyString(item.title, `Conversion Bottleneck #${idx + 1}`),
      slideRef: toNonEmptyString(item.slideRef, `Slide ${idx + 1}`),
      severity: sev,
      diagnosis: toNonEmptyString(
        item.diagnosis,
        'Visual hierarchy fails to answer key buyer questions within the first 2 seconds on mobile.'
      ),
      revenueImpact: toNonEmptyString(
        item.revenueImpact,
        'Reduces add-to-cart rate among mobile shoppers scanning the gallery before reading descriptions.'
      ),
    };
  });

  return {
    overallScore: clampScore(obj.overallScore, computedAverage),
    verdict: toNonEmptyString(
      obj.verdict,
      'Strong base product photography, but missing mobile-scannable value callouts and visual proof leave conversions on the table.'
    ),
    rubricScores,
    topKillers,
  };
}

export function validateStage3Output(data: unknown, expectedSlides: number): Stage3CreativeOutput {
  if (!data || typeof data !== 'object') {
    throw new Error('Stage 3 output must be a JSON object.');
  }
  const obj = data as Record<string, unknown>;
  const rawBreakdowns = Array.isArray(obj.slideBreakdowns) ? obj.slideBreakdowns : [];
  const rawShots = Array.isArray(obj.nextShotsToCreate) ? obj.nextShotsToCreate : [];

  if (rawBreakdowns.length === 0 || rawShots.length === 0) {
    throw new Error('Stage 3 output missing slideBreakdowns or nextShotsToCreate.');
  }

  const slideBreakdowns: SlideBreakdownItem[] = [];
  for (let i = 0; i < expectedSlides; i++) {
    const item = (rawBreakdowns[i] ?? {}) as Record<string, unknown>;
    const overlay = (item.overlayCopyRewrite ?? {}) as Record<string, unknown>;
    slideBreakdowns.push({
      slideNumber: typeof item.slideNumber === 'number' ? item.slideNumber : i + 1,
      whatWorks: toStringArray(item.whatWorks, [
        'Clean product visibility without distracting clutter.',
        'Consistent lighting matches premium category expectations.',
      ]).slice(0, 2),
      whatHurts: toStringArray(item.whatHurts, [
        'Lacks an immediate mobile-legible value callout explaining why to buy.',
        'Leaves high-intent shopper questions unanswered in the visual frame.',
      ]).slice(0, 2),
      overlayCopyRewrite: {
        headline: toNonEmptyString(overlay.headline, 'Built to Outperform Everyday Alternatives'),
        subheadline: toNonEmptyString(
          overlay.subheadline,
          'Engineered for daily durability with verified performance metrics.'
        ),
      },
    });
  }

  const nextShotsToCreate: NextShotBrief[] = rawShots.slice(0, 3).map((shot, idx) => {
    const item = (shot ?? {}) as Record<string, unknown>;
    return {
      shotTitle: toNonEmptyString(item.shotTitle, `High-Converting Shot Brief #${idx + 1}`),
      concept: toNonEmptyString(item.concept, 'Clean visual comparison and proof infographic.'),
      exactHeadline: toNonEmptyString(item.exactHeadline, 'See the Difference in Seconds'),
      subtext: toNonEmptyString(item.subtext, 'Concrete specs and buyer proof designed for mobile screens.'),
      visualLayout: toNonEmptyString(
        item.visualLayout,
        'Top 25% bold headline, center product macro with 3 crisp callout lines, bottom trust bar.'
      ),
      whyItConverts: toNonEmptyString(
        item.whyItConverts,
        'Eliminates buyer hesitation right before the add-to-cart click.'
      ),
    };
  });

  return {
    slideBreakdowns,
    nextShotsToCreate,
  };
}

export function sanitizeExternalUrl(url: string, fallback: string): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export interface ScoreTier {
  label: 'Strong' | 'Needs Work' | 'Critical';
  hex: string;
  textClass: string;
  bgClass: string;
  barClass: string;
}

export function getScoreTier(score: number): ScoreTier {
  if (score >= 80) {
    return {
      label: 'Strong',
      hex: '#059669',
      textClass: 'text-[#059669]',
      bgClass: 'bg-emerald-50 border-emerald-200',
      barClass: 'bg-[#059669]',
    };
  }
  if (score >= 50) {
    return {
      label: 'Needs Work',
      hex: '#D97706',
      textClass: 'text-[#D97706]',
      bgClass: 'bg-amber-50 border-amber-200',
      barClass: 'bg-[#D97706]',
    };
  }
  return {
    label: 'Critical',
    hex: '#DC2626',
    textClass: 'text-[#DC2626]',
    bgClass: 'bg-red-50 border-red-200',
    barClass: 'bg-[#DC2626]',
  };
}

export function shortenModelLabel(model: string): string {
  const normalized = model.toLowerCase();
  if (normalized.includes('gemini-2.5-flash')) return 'Flash';
  if (normalized.includes('gemini-2.5-pro')) return 'Pro';
  if (normalized.includes('gemini-4-hydrogen')) return '4-Flash';
  if (normalized.includes('claude-3-7-sonnet') || normalized.includes('claude-3.7-sonnet')) return 'Claude 3.7';
  if (normalized.includes('claude-3-5-sonnet')) return 'Claude 3.5';
  if (normalized.includes('claude-3-5-haiku')) return 'Haiku';
  if (normalized.includes('gpt-4o-mini')) return '4o-mini';
  if (normalized.includes('gpt-4o')) return 'GPT-4o';
  if (normalized.includes('o3-mini')) return 'o3-mini';
  const parts = model.split('/');
  const last = parts[parts.length - 1] ?? model;
  return last.length > 14 ? `${last.slice(0, 12)}…` : last;
}

export function formatPipelineSummary(config: ModelConfig): string {
  const s1 = shortenModelLabel(config.stage1.model);
  const s2 = shortenModelLabel(config.stage2.model);
  const s3 = shortenModelLabel(config.stage3.model);
  return `${s1} → ${s2} → ${s3}`;
}

export function validateAuditInput(
  slides: UploadedSlide[],
  context: ProductContext
): string | null {
  if (slides.length === 0) {
    return 'Upload at least 1 product image (up to 6) before running a visual CRO audit.';
  }
  if (slides.length > 6) {
    return 'A maximum of 6 product images can be audited per run. Remove extra slides to continue.';
  }
  if (!context.productName.trim()) {
    return 'Enter a Product Name & Category so the CRO strategist can calibrate scoring to your niche.';
  }
  if (!context.price.trim()) {
    return 'Enter a Product Price (e.g., $48) to evaluate price-to-value visual justification.';
  }
  return null;
}

export function formatBriefsForClipboard(report: FinalAuditReport): string {
  const header = `DESIGNER SHOT BRIEFS — ${report.productContext.productName} (${report.productContext.platform}, ${report.productContext.price})`;
  const divider = '='.repeat(60);
  const items = report.creative.nextShotsToCreate.map((shot, idx) => {
    return [
      `SHOT ${idx + 1}: ${shot.shotTitle}`,
      `Concept: ${shot.concept}`,
      `Exact Headline: "${shot.exactHeadline}"`,
      `Subtext: "${shot.subtext}"`,
      `Visual Layout: ${shot.visualLayout}`,
      `Why It Converts: ${shot.whyItConverts}`,
    ].join('\n');
  });
  return [header, divider, ...items].join('\n\n');
}

export function formatLatency(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0.0s';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}
