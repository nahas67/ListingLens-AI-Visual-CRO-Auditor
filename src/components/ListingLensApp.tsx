'use client';

import React, { useState, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  Clock,
  Cpu,
  Eye,
  PenTool,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  AppSettings,
  AuditProgressState,
  FinalAuditReport,
  ProductContext,
  UploadedSlide,
} from '@/src/types/audit';
import { DEFAULT_APP_SETTINGS } from '@/src/types/audit';
import {
  SAMPLE_AUDIT_REPORT,
  SAMPLE_PRODUCT_CONTEXT,
  SAMPLE_SLIDES,
} from '@/src/data/sampleAudit';
import { runVisualCroAuditPipeline } from '@/src/services/aiRouter';
import { formatLatency, validateAuditInput } from '@/src/utils/auditValidation';
import { TopBar } from './TopBar';
import { InputRail } from './InputRail';
import { PipelineStepper } from './PipelineStepper';
import { ScoreHeroCard } from './ScoreHeroCard';
import { ConversionKillers } from './ConversionKillers';
import { SlideBreakdown } from './SlideBreakdown';
import { ShotBriefs } from './ShotBriefs';
import { UpgradeBanner } from './UpgradeBanner';
import { SettingsDrawer } from './SettingsDrawer';

const SETTINGS_STORAGE_KEY = 'listinglens_settings_v1';

const EMPTY_CONTEXT: ProductContext = {
  productName: '',
  price: '',
  platform: 'Shopify',
  targetBuyer: '',
};

function createIdleProgress(settings: AppSettings): AuditProgressState {
  return {
    isRunning: false,
    activeStage: null,
    stages: {
      1: {
        status: 'idle',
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
}

function mergeStoredSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_APP_SETTINGS;
  const obj = raw as Partial<AppSettings>;
  return {
    models: {
      preset: obj.models?.preset ?? DEFAULT_APP_SETTINGS.models.preset,
      stage1: { ...DEFAULT_APP_SETTINGS.models.stage1, ...obj.models?.stage1 },
      stage2: { ...DEFAULT_APP_SETTINGS.models.stage2, ...obj.models?.stage2 },
      stage3: { ...DEFAULT_APP_SETTINGS.models.stage3, ...obj.models?.stage3 },
    },
    keys: {
      ...DEFAULT_APP_SETTINGS.keys,
      ...obj.keys,
    },
    branding: {
      ...DEFAULT_APP_SETTINGS.branding,
      ...obj.branding,
    },
  };
}

const settingsListeners = new Set<() => void>();
let cachedRawSettings: string | null = null;
let cachedParsedSettings: AppSettings = DEFAULT_APP_SETTINGS;

function subscribeToSettings(callback: () => void) {
  settingsListeners.add(callback);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === SETTINGS_STORAGE_KEY || e.key === null) {
      callback();
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => {
    settingsListeners.delete(callback);
    window.removeEventListener('storage', handleStorage);
  };
}

function getSettingsSnapshot(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw === cachedRawSettings) {
      return cachedParsedSettings;
    }
    cachedRawSettings = raw;
    cachedParsedSettings = raw ? mergeStoredSettings(JSON.parse(raw)) : DEFAULT_APP_SETTINGS;
    return cachedParsedSettings;
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

function getServerSettingsSnapshot(): AppSettings {
  return DEFAULT_APP_SETTINGS;
}

function writeStoredSettings(next: AppSettings | null) {
  try {
    if (next === null) {
      window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
      cachedRawSettings = null;
      cachedParsedSettings = DEFAULT_APP_SETTINGS;
    } else {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, serialized);
      cachedRawSettings = serialized;
      cachedParsedSettings = next;
    }
  } catch {
    // Ignore storage quota errors
  }
  settingsListeners.forEach((listener) => listener());
}

export function ListingLensApp() {
  const settings = useSyncExternalStore(
    subscribeToSettings,
    getSettingsSnapshot,
    getServerSettingsSnapshot
  );
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [slides, setSlides] = useState<UploadedSlide[]>([]);
  const [productContext, setProductContext] = useState<ProductContext>(EMPTY_CONTEXT);
  const [report, setReport] = useState<FinalAuditReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<AuditProgressState>(() =>
    createIdleProgress(DEFAULT_APP_SETTINGS)
  );

  const handleSettingsChange = (next: AppSettings) => {
    writeStoredSettings(next);
    if (!progress.isRunning) {
      setProgress(createIdleProgress(next));
    }
  };

  const handleResetDefaults = () => {
    writeStoredSettings(null);
    setProgress(createIdleProgress(DEFAULT_APP_SETTINGS));
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    setSlides(SAMPLE_SLIDES);
    setProductContext(SAMPLE_PRODUCT_CONTEXT);
    setReport(SAMPLE_AUDIT_REPORT);
  };

  const handleClearAll = () => {
    setErrorMessage(null);
    setSlides([]);
    setProductContext(EMPTY_CONTEXT);
    setReport(null);
    setProgress(createIdleProgress(settings));
  };

  const handleRunAudit = async () => {
    const validationError = validateAuditInput(slides, productContext);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    try {
      const result = await runVisualCroAuditPipeline({
        slides,
        productContext,
        settings,
        onProgress: (nextProgress) => setProgress(nextProgress),
      });
      setReport(result);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while running the visual CRO audit.';
      setErrorMessage(message);
    }
  };

  const handleExportPdf = () => {
    if (!report) return;
    window.print();
  };

  const formattedTimestamp = report
    ? new Date(report.createdAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F172A] flex flex-col">
      <TopBar
        modelConfig={settings.models}
        paymentUrl={settings.branding.paymentUrl}
        hasReport={Boolean(report)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onExportPdf={handleExportPdf}
      />

      {/* Print-Only White-Label Agency Header */}
      {report && (
        <div className="print-only hidden border-b border-slate-300 pb-4 mb-6">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-lg font-bold tracking-tight text-[#0F172A]">
                {settings.branding.agencyName || 'ListingLens CRO Studio'}
              </p>
              <p className="text-xs text-[#475569] mt-0.5">
                Multi-Model Visual CRO Audit Report · {report.productContext.platform} ·{' '}
                {report.productContext.price}
              </p>
            </div>
            <p className="text-xs font-mono text-[#475569]">{formattedTimestamp}</p>
          </div>
        </div>
      )}

      {/* Main 12-Column Responsive Workspace */}
      <main className="print-report-root flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Rail (4 Columns) */}
          <InputRail
            slides={slides}
            productContext={productContext}
            progress={progress}
            errorMessage={errorMessage}
            onSlidesChange={setSlides}
            onProductContextChange={setProductContext}
            onRunAudit={() => void handleRunAudit()}
            onLoadSample={handleLoadSample}
            onClearAll={handleClearAll}
            onNoticeError={setErrorMessage}
          />

          {/* Right Report Canvas (8 Columns) */}
          <div className="print-report-canvas lg:col-span-8 space-y-5 min-w-0">
            {/* Live Running Banner on Canvas */}
            {progress.isRunning && (
              <div className="no-print bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-[#0F172A] tracking-tight">
                    Auditing {productContext.productName || 'Your Product Gallery'}…
                  </h2>
                  <p className="text-xs text-[#475569] mt-1">
                    Executing Vision Extraction, CRO Scoring, and Creative Rewrite stages sequentially.
                  </p>
                </div>
                <PipelineStepper progress={progress} />
              </div>
            )}

            {/* Empty State */}
            {!report && !progress.isRunning && (
              <section
                aria-labelledby="empty-state-heading"
                className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-8"
              >
                <div className="space-y-3 max-w-2xl">
                  <p className="text-xs font-mono text-[#475569]">
                    Multi-Model Visual CRO Auditor · Shopify · Amazon · D2C
                  </p>
                  <h2
                    id="empty-state-heading"
                    className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#0F172A] leading-tight text-balance"
                  >
                    Turn silent product photos into mobile-first conversion assets.
                  </h2>
                  <p className="text-[14.5px] leading-relaxed text-[#475569]">
                    Upload 1 to 6 listing images on the left to run a 3-stage visual audit. ListingLens inspects what is literally visible in your photos, ranks your top 3 conversion killers, and writes designer-ready copy rewrites and new shot briefs.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleLoadSample}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-[13px] font-medium hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Try Sample Product Audit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-white text-[13px] font-medium text-[#0F172A] hover:bg-slate-50 transition-colors"
                    >
                      <Cpu className="w-4 h-4 text-[#475569]" />
                      <span>Configure AI Models</span>
                    </button>
                  </div>
                </div>

                {/* 3-Stage Pipeline Overview */}
                <div className="pt-6 border-t border-[#E2E8F0]">
                  <p className="text-xs font-semibold text-[#0F172A] mb-4">
                    What the 3-Stage Multi-Model Audit Produces
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="rounded-lg bg-[#FAFAFA] border border-[#E2E8F0] p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[#94A3B8]">01</span>
                        <Eye className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
                      </div>
                      <h3 className="text-[13.5px] font-semibold text-[#0F172A]">
                        Vision Extractor
                      </h3>
                      <p className="text-xs leading-relaxed text-[#475569]">
                        Reads every slide literally for mobile font legibility, hero crop ratio, contrast, and missing visual proof.
                      </p>
                      <p className="text-[11px] font-mono text-[#475569] pt-1">
                        {settings.models.stage1.model}
                      </p>
                    </div>

                    <div className="rounded-lg bg-[#FAFAFA] border border-[#E2E8F0] p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[#94A3B8]">02</span>
                        <Target className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
                      </div>
                      <h3 className="text-[13.5px] font-semibold text-[#0F172A]">
                        CRO Strategist
                      </h3>
                      <p className="text-xs leading-relaxed text-[#475569]">
                        Scores your listing 0–100 across 5 conversion dimensions and isolates the top 3 revenue-leaking flaws.
                      </p>
                      <p className="text-[11px] font-mono text-[#475569] pt-1">
                        {settings.models.stage2.model}
                      </p>
                    </div>

                    <div className="rounded-lg bg-[#FAFAFA] border border-[#E2E8F0] p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[#94A3B8]">03</span>
                        <PenTool className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
                      </div>
                      <h3 className="text-[13.5px] font-semibold text-[#0F172A]">
                        Creative Director
                      </h3>
                      <p className="text-xs leading-relaxed text-[#475569]">
                        Delivers slide-by-slide overlay copy rewrites plus 3 new infographic &amp; lifestyle shot briefs for Figma.
                      </p>
                      <p className="text-[11px] font-mono text-[#475569] pt-1">
                        {settings.models.stage3.model}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Completed Report State */}
            {report && (
              <div className="space-y-6" data-testid="audit-report-canvas">
                {/* 1. Report Meta Bar */}
                <section className="print-card bg-white border border-[#E2E8F0] rounded-xl px-5 py-4 space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                        <span className="font-semibold text-[#0F172A]">
                          {report.productContext.platform}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#0F172A]">
                          {report.productContext.price}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formattedTimestamp}</span>
                        {report.isSample && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#D97706] font-medium">Sample Report</span>
                          </>
                        )}
                      </div>
                      <h2 className="text-lg font-semibold text-[#0F172A] tracking-tight mt-1">
                        {report.productContext.productName}
                      </h2>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#475569] shrink-0">
                      <Clock className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
                      <span>Total: {formatLatency(report.execution.totalLatencyMs)}</span>
                    </div>
                  </div>

                  {/* Per-stage model metadata */}
                  <div className="pt-2.5 border-t border-[#E2E8F0] flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-mono text-[#475569]">
                    {report.execution.stages.map((st, idx) => (
                      <React.Fragment key={st.stage}>
                        {idx > 0 && (
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                        )}
                        <span>
                          <span className="text-[#94A3B8]">{st.stageLabel}:</span>{' '}
                          <span className="text-[#0F172A]">{st.actualModel}</span>
                        </span>
                      </React.Fragment>
                    ))}
                  </div>

                  {/* Subtle non-blocking fallback notice if external provider fell back */}
                  {report.execution.fallbackNotices.length > 0 && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 flex items-start gap-2 text-xs text-amber-900">
                      <AlertTriangle
                        className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-0.5">
                        {report.execution.fallbackNotices.map((notice, idx) => (
                          <p key={idx}>{notice}</p>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                {/* 2. Executive Score Card */}
                <ScoreHeroCard strategy={report.strategy} />

                {/* 3. Top 3 Conversion Killers */}
                <ConversionKillers killers={report.strategy.topKillers} />

                {/* 4. Slide-by-Slide Visual Breakdown */}
                <SlideBreakdown
                  slides={report.slides}
                  breakdowns={report.creative.slideBreakdowns}
                />

                {/* 5. Next 3 High-Converting Shots (Designer Brief) */}
                <ShotBriefs report={report} />

                {/* 6. Conversion Upgrade Banner */}
                <UpgradeBanner paymentUrl={settings.branding.paymentUrl} />

                {/* Print-Only White-Label Footer */}
                <footer className="print-only hidden pt-4 border-t border-slate-300 text-[11px] text-[#475569] flex items-center justify-between">
                  <span>{settings.branding.reportFooterNote}</span>
                  <span className="font-mono">{settings.branding.agencyName}</span>
                </footer>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Slide-Over Settings & Models Drawer */}
      <SettingsDrawer
        isOpen={isSettingsOpen}
        settings={settings}
        onClose={() => setIsSettingsOpen(false)}
        onChange={handleSettingsChange}
        onResetDefaults={handleResetDefaults}
      />
    </div>
  );
}
