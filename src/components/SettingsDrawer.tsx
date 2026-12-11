'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, EyeOff, RotateCcw, ShieldCheck, X } from 'lucide-react';
import type {
  AppSettings,
  ModelProvider,
  PipelinePreset,
  StageModelSetting,
} from '@/src/types/audit';
import {
  PRESET_CONFIGS,
  PROVIDER_MODEL_OPTIONS,
} from '@/src/types/audit';

interface SettingsDrawerProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onChange: (next: AppSettings) => void;
  onResetDefaults: () => void;
}

const PROVIDERS: Array<{ id: ModelProvider; label: string }> = [
  { id: 'gemini', label: 'Google Gemini' },
  { id: 'openai', label: 'OpenAI' },
  { id: 'anthropic', label: 'Anthropic' },
  { id: 'openrouter', label: 'OpenRouter' },
];

const STAGES: Array<{
  key: 'stage1' | 'stage2' | 'stage3';
  title: string;
  role: string;
}> = [
  { key: 'stage1', title: 'Stage 1 · Vision Extractor', role: 'Inspects literal pixels & mobile readability' },
  { key: 'stage2', title: 'Stage 2 · CRO Strategist', role: 'Scores 5 rubric dimensions & ranks top killers' },
  { key: 'stage3', title: 'Stage 3 · Creative Director', role: 'Writes overlay copy & 3 designer shot briefs' },
];

const KEY_FIELDS: Array<{
  key: keyof AppSettings['keys'];
  label: string;
  placeholder: string;
  helper: string;
}> = [
  {
    key: 'openai',
    label: 'OpenAI API Key',
    placeholder: 'sk-...',
    helper: 'Required for GPT-4o, GPT-4o-mini, or o3-mini stages',
  },
  {
    key: 'anthropic',
    label: 'Anthropic API Key',
    placeholder: 'sk-ant-...',
    helper: 'Required for Claude 3.7 Sonnet stages',
  },
  {
    key: 'openrouter',
    label: 'OpenRouter API Key',
    placeholder: 'sk-or-v1-...',
    helper: 'Route any custom model ID through OpenRouter',
  },
  {
    key: 'gemini',
    label: 'Gemini API Key Override (Optional)',
    placeholder: 'Leave blank to use built-in Gemini key',
    helper: 'Built-in server key is active by default — only set to override',
  },
];

export function SettingsDrawer({
  isOpen,
  settings,
  onClose,
  onChange,
  onResetDefaults,
}: SettingsDrawerProps) {
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handlePresetChange = (preset: PipelinePreset) => {
    if (preset === 'custom') {
      onChange({
        ...settings,
        models: { ...settings.models, preset: 'custom' },
      });
      return;
    }
    onChange({
      ...settings,
      models: {
        preset,
        ...PRESET_CONFIGS[preset],
      },
    });
  };

  const handleStageUpdate = (
    stageKey: 'stage1' | 'stage2' | 'stage3',
    patch: Partial<StageModelSetting>
  ) => {
    const current = settings.models[stageKey];
    let nextStage: StageModelSetting = { ...current, ...patch };

    // If provider changed, default model to the first recommended option for that provider
    if (patch.provider && patch.provider !== current.provider && !patch.model) {
      nextStage = {
        ...nextStage,
        model: PROVIDER_MODEL_OPTIONS[patch.provider][0],
      };
    }

    onChange({
      ...settings,
      models: {
        ...settings.models,
        preset: 'custom',
        [stageKey]: nextStage,
      },
    });
  };

  const handleKeyUpdate = (keyName: keyof AppSettings['keys'], value: string) => {
    onChange({
      ...settings,
      keys: {
        ...settings.keys,
        [keyName]: value,
      },
    });
  };

  const handleBrandingUpdate = (
    field: keyof AppSettings['branding'],
    value: string
  ) => {
    onChange({
      ...settings,
      branding: {
        ...settings.branding,
        [field]: value,
      },
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-drawer-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg bg-white h-full border-l border-[#E2E8F0] flex flex-col shadow-xl"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 shrink-0">
              <div>
                <h2
                  id="settings-drawer-title"
                  className="text-[15px] font-semibold text-[#0F172A]"
                >
                  Settings &amp; Models
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Configure 3-stage AI routing, provider keys, and PDF branding
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Settings & Models"
                className="p-1.5 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-7">
              {/* 1. Preset Pipeline Modes */}
              <section className="space-y-3">
                <div>
                  <h3 className="text-xs font-semibold text-[#0F172A]">
                    Preset Pipeline Mode
                  </h3>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Switch between zero-setup Gemini or multi-provider routing in one click
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {[
                    {
                      id: 'auto_gemini' as PipelinePreset,
                      title: 'Auto Gemini (Zero Setup)',
                      detail: 'Flash → Pro → Pro · Works immediately with built-in Gemini',
                    },
                    {
                      id: 'best_of_breed' as PipelinePreset,
                      title: 'Best-of-Breed Multi-Model',
                      detail: 'Gemini 2.5 Flash (Vision) → Claude 3.7 Sonnet (Strategy) → GPT-4o (Copy)',
                    },
                    {
                      id: 'custom' as PipelinePreset,
                      title: 'Custom Routing',
                      detail: 'Configure independent provider, model ID, and temperature per stage',
                    },
                  ].map((preset) => {
                    const selected = settings.models.preset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handlePresetChange(preset.id)}
                        className={`text-left rounded-xl border p-3.5 transition-colors ${
                          selected
                            ? 'border-[#0F172A] bg-slate-50'
                            : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[#0F172A]">
                            {preset.title}
                          </span>
                          <span
                            className={`text-[11px] font-mono ${
                              selected ? 'text-[#059669] font-semibold' : 'text-[#94A3B8]'
                            }`}
                          >
                            {selected ? 'Active' : 'Select'}
                          </span>
                        </div>
                        <p className="text-xs text-[#475569] mt-1">{preset.detail}</p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Per-Stage Controls */}
              <section className="space-y-3.5 pt-5 border-t border-[#E2E8F0]">
                <div>
                  <h3 className="text-xs font-semibold text-[#0F172A]">
                    Per-Stage Model Routing
                  </h3>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Any external provider missing a key automatically falls back to built-in Gemini
                  </p>
                </div>

                <div className="space-y-3.5">
                  {STAGES.map((stage) => {
                    const cfg = settings.models[stage.key];
                    const suggestedModels = PROVIDER_MODEL_OPTIONS[cfg.provider];
                    const isCustomModel = !suggestedModels.includes(cfg.model);

                    return (
                      <div
                        key={stage.key}
                        className="rounded-xl border border-[#E2E8F0] bg-[#FAFAFA] p-4 space-y-3"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#0F172A]">{stage.title}</p>
                          <p className="text-[11px] text-[#475569] mt-0.5">{stage.role}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label
                              htmlFor={`${stage.key}-provider`}
                              className="block text-[11px] font-medium text-[#475569] mb-1"
                            >
                              Provider
                            </label>
                            <select
                              id={`${stage.key}-provider`}
                              value={cfg.provider}
                              onChange={(e) =>
                                handleStageUpdate(stage.key, {
                                  provider: e.target.value as ModelProvider,
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                            >
                              {PROVIDERS.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor={`${stage.key}-model`}
                              className="block text-[11px] font-medium text-[#475569] mb-1"
                            >
                              Model
                            </label>
                            {cfg.provider === 'openrouter' || isCustomModel ? (
                              <input
                                id={`${stage.key}-model`}
                                type="text"
                                value={cfg.model}
                                onChange={(e) =>
                                  handleStageUpdate(stage.key, { model: e.target.value })
                                }
                                placeholder="e.g., anthropic/claude-3.7-sonnet"
                                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-mono text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                              />
                            ) : (
                              <select
                                id={`${stage.key}-model`}
                                value={cfg.model}
                                onChange={(e) =>
                                  handleStageUpdate(stage.key, { model: e.target.value })
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-mono text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                              >
                                {suggestedModels.map((m) => (
                                  <option key={m} value={m}>
                                    {m}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </div>

                        {/* Temperature Slider */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <label
                              htmlFor={`${stage.key}-temp`}
                              className="font-medium text-[#475569]"
                            >
                              Temperature
                            </label>
                            <span className="font-mono tabular-nums text-[#0F172A] font-medium">
                              {cfg.temperature.toFixed(1)}
                            </span>
                          </div>
                          <input
                            id={`${stage.key}-temp`}
                            type="range"
                            min={0}
                            max={1}
                            step={0.1}
                            value={cfg.temperature}
                            onChange={(e) =>
                              handleStageUpdate(stage.key, {
                                temperature: parseFloat(e.target.value),
                              })
                            }
                            className="w-full accent-[#0F172A]"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 3. API Keys Section */}
              <section className="space-y-3.5 pt-5 border-t border-[#E2E8F0]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      Provider API Keys
                    </h3>
                    <p className="text-xs text-[#475569] mt-0.5 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#059669] shrink-0" />
                      <span>Stored locally in your browser only</span>
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {KEY_FIELDS.map((field) => {
                    const revealed = Boolean(revealedKeys[field.key]);
                    return (
                      <div key={field.key}>
                        <label
                          htmlFor={`api-key-${field.key}`}
                          className="block text-xs font-medium text-[#0F172A] mb-1"
                        >
                          {field.label}
                        </label>
                        <div className="relative flex items-center">
                          <input
                            id={`api-key-${field.key}`}
                            type={revealed ? 'text' : 'password'}
                            autoComplete="off"
                            spellCheck={false}
                            value={settings.keys[field.key]}
                            onChange={(e) => handleKeyUpdate(field.key, e.target.value)}
                            placeholder={field.placeholder}
                            className="w-full pl-3 pr-10 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-mono text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedKeys((prev) => ({
                                ...prev,
                                [field.key]: !prev[field.key],
                              }))
                            }
                            aria-label={`${revealed ? 'Hide' : 'Show'} ${field.label}`}
                            className="absolute right-2 p-1 rounded text-[#475569] hover:text-[#0F172A]"
                          >
                            {revealed ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <p className="text-[11px] text-[#94A3B8] mt-1">{field.helper}</p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 4. Monetization & White-Label Branding */}
              <section className="space-y-3.5 pt-5 border-t border-[#E2E8F0]">
                <div>
                  <h3 className="text-xs font-semibold text-[#0F172A]">
                    Monetization &amp; White-Label PDF Branding
                  </h3>
                  <p className="text-xs text-[#475569] mt-0.5">
                    Customize upgrade CTAs and exported client PDF headers &amp; footers
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="payment-url-input"
                      className="block text-xs font-medium text-[#0F172A] mb-1"
                    >
                      Payment / Upgrade URL
                    </label>
                    <input
                      id="payment-url-input"
                      type="url"
                      value={settings.branding.paymentUrl}
                      onChange={(e) => handleBrandingUpdate('paymentUrl', e.target.value)}
                      placeholder="https://buy.stripe.com/your-founding-pass-link"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-mono text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="agency-name-input"
                      className="block text-xs font-medium text-[#0F172A] mb-1"
                    >
                      Agency / Brand Name
                    </label>
                    <input
                      id="agency-name-input"
                      type="text"
                      value={settings.branding.agencyName}
                      onChange={(e) => handleBrandingUpdate('agencyName', e.target.value)}
                      placeholder="ListingLens CRO Studio"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="report-footer-input"
                      className="block text-xs font-medium text-[#0F172A] mb-1"
                    >
                      Report Footer Note
                    </label>
                    <input
                      id="report-footer-input"
                      type="text"
                      value={settings.branding.reportFooterNote}
                      onChange={(e) => handleBrandingUpdate('reportFooterNote', e.target.value)}
                      placeholder="Confidential Visual CRO Audit"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A]"
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#FAFAFA] flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={onResetDefaults}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Defaults</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-slate-800 transition-colors"
              >
                Save &amp; Close
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
