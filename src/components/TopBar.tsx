'use client';

import React from 'react';
import { Aperture, ArrowUpRight, FileDown, Settings } from 'lucide-react';
import type { ModelConfig } from '@/src/types/audit';
import { DEFAULT_PAYMENT_URL } from '@/src/types/audit';
import { formatPipelineSummary, sanitizeExternalUrl } from '@/src/utils/auditValidation';

interface TopBarProps {
  modelConfig: ModelConfig;
  paymentUrl: string;
  hasReport: boolean;
  onOpenSettings: () => void;
  onExportPdf: () => void;
}

export function TopBar({
  modelConfig,
  paymentUrl,
  hasReport,
  onOpenSettings,
  onExportPdf,
}: TopBarProps) {
  const pipelineLabel = formatPipelineSummary(modelConfig);
  const safePaymentUrl = sanitizeExternalUrl(paymentUrl, DEFAULT_PAYMENT_URL);

  return (
    <header className="no-print sticky top-0 z-30 h-14 w-full bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left: Brand + Active Pipeline */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <span
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#0F172A] text-white"
              aria-hidden="true"
            >
              <Aperture className="w-4 h-4" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-[#0F172A] whitespace-nowrap">
              ListingLens
            </span>
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-[#E2E8F0] shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={onOpenSettings}
            title="Configure multi-model pipeline"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 border border-[#E2E8F0] text-[12px] font-mono text-[#475569] hover:text-[#0F172A] hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{pipelineLabel}</span>
          </button>
        </div>

        {/* Right: Settings, Export PDF, Primary CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[13px] font-medium text-[#0F172A] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            aria-label="Settings & Models"
          >
            <Settings className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#475569]" />
            <span className="hidden md:inline">Settings &amp; Models</span>
            <span className="hidden sm:inline md:hidden">Settings</span>
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            disabled={!hasReport}
            className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[13px] font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            aria-label="Export PDF"
          >
            <FileDown className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#475569]" />
            <span className="hidden sm:inline">Export PDF</span>
          </button>

          <a
            href={safePaymentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs sm:text-[13px] font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <span className="hidden sm:inline">Get Unlimited Audits — $200</span>
            <span className="sm:hidden">$200 Pass</span>
            <ArrowUpRight className="w-3.5 h-3.5 opacity-80" />
          </a>
        </div>
      </div>
    </header>
  );
}
