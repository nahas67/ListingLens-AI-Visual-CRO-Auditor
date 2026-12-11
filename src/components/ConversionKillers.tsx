'use client';

import React from 'react';
import { AlertTriangle, TrendingDown } from 'lucide-react';
import type { ConversionKiller } from '@/src/types/audit';

interface ConversionKillersProps {
  killers: ConversionKiller[];
}

export function ConversionKillers({ killers }: ConversionKillersProps) {
  return (
    <section aria-labelledby="conversion-killers-heading" className="space-y-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="conversion-killers-heading"
          className="text-[15px] font-semibold text-[#0F172A] tracking-tight"
        >
          Top 3 Conversion Killers
        </h2>
        <span className="text-xs text-[#475569]">
          Ranked by estimated mobile add-to-cart drag
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5">
        {killers.map((killer, index) => {
          const isCritical = killer.severity === 'Critical';
          return (
            <article
              key={`${killer.title}-${index}`}
              className="print-card bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xs font-mono font-semibold tabular-nums text-[#94A3B8]">
                    0{index + 1}
                  </span>
                  <h3 className="text-[14.5px] font-semibold text-[#0F172A] leading-snug">
                    {killer.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 text-xs shrink-0">
                  <span className="font-mono text-[#475569] bg-slate-100 px-2 py-0.5 rounded-md">
                    {killer.slideRef}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-medium px-2 py-0.5 rounded-md border ${
                      isCritical
                        ? 'bg-red-50 text-[#DC2626] border-red-200'
                        : 'bg-amber-50 text-[#D97706] border-amber-200'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                    <span>{killer.severity}</span>
                  </span>
                </div>
              </div>

              <p className="text-[13.5px] leading-relaxed text-[#475569]">
                {killer.diagnosis}
              </p>

              <div className="flex items-start gap-2 rounded-lg bg-[#FAFAFA] border border-[#E2E8F0] px-3.5 py-2.5">
                <TrendingDown
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    isCritical ? 'text-[#DC2626]' : 'text-[#D97706]'
                  }`}
                  aria-hidden="true"
                />
                <p className="text-xs leading-relaxed text-[#0F172A]">
                  <span className="font-semibold">Revenue Impact: </span>
                  <span className="text-[#475569]">{killer.revenueImpact}</span>
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
