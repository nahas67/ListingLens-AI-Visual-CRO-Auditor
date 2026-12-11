'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { DEFAULT_PAYMENT_URL } from '@/src/types/audit';
import { sanitizeExternalUrl } from '@/src/utils/auditValidation';

interface UpgradeBannerProps {
  paymentUrl: string;
}

export function UpgradeBanner({ paymentUrl }: UpgradeBannerProps) {
  const safeUrl = sanitizeExternalUrl(paymentUrl, DEFAULT_PAYMENT_URL);

  return (
    <section
      aria-labelledby="upgrade-banner-heading"
      className="no-print bg-[#0F172A] text-white rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
    >
      <div className="space-y-1.5 max-w-xl">
        <h2
          id="upgrade-banner-heading"
          className="text-base font-semibold tracking-tight text-white"
        >
          Audit Your Entire Catalog — $200 Founding Pass (One-Time)
        </h2>
        <p className="text-[13px] leading-relaxed text-slate-300">
          Unlock unlimited SKU audits, multi-model routing across Gemini, Claude &amp; GPT-4o, and white-label PDF client reports with no recurring subscription.
        </p>
      </div>

      <a
        href={safeUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-white text-[#0F172A] text-[13px] font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <span>Get Founding Pass — $200</span>
        <ArrowUpRight className="w-4 h-4" />
      </a>
    </section>
  );
}
