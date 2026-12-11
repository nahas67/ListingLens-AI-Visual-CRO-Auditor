'use client';

import React, { useState } from 'react';
import { Check, Copy, Layers } from 'lucide-react';
import type { FinalAuditReport } from '@/src/types/audit';
import { formatBriefsForClipboard } from '@/src/utils/auditValidation';

interface ShotBriefsProps {
  report: FinalAuditReport;
}

export function ShotBriefs({ report }: ShotBriefsProps) {
  const [copiedAll, setCopiedAll] = useState(false);

  const handleCopyAll = async () => {
    const formatted = formatBriefsForClipboard(report);
    try {
      await navigator.clipboard.writeText(formatted);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = formatted;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  return (
    <section aria-labelledby="shot-briefs-heading" className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="shot-briefs-heading"
            className="text-[15px] font-semibold text-[#0F172A] tracking-tight"
          >
            Next 3 High-Converting Shots (Designer Brief)
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Ready-to-hand-off art direction for your photographer or Figma designer
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCopyAll()}
          className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          {copiedAll ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#059669]" />
              <span className="text-[#059669]">Copied All Briefs</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[#475569]" />
              <span>Copy All Briefs</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {report.creative.nextShotsToCreate.map((shot, idx) => (
          <article
            key={`${shot.shotTitle}-${idx}`}
            className="print-card bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-baseline gap-2.5">
                <span className="text-xs font-mono font-semibold tabular-nums text-[#94A3B8]">
                  SHOT 0{idx + 1}
                </span>
                <h3 className="text-[15px] font-semibold text-[#0F172A] leading-snug">
                  {shot.shotTitle}
                </h3>
              </div>
              <Layers className="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5" aria-hidden="true" />
            </div>

            <p className="text-[13.5px] leading-relaxed text-[#475569]">
              <span className="font-medium text-[#0F172A]">Concept: </span>
              {shot.concept}
            </p>

            {/* Headline & Subtext */}
            <div className="rounded-lg bg-[#FAFAFA] border border-[#E2E8F0] p-3.5 space-y-1">
              <p className="text-[11px] font-medium text-[#94A3B8]">On-Image Copy</p>
              <p className="text-[14.5px] font-semibold text-[#0F172A]">
                “{shot.exactHeadline}”
              </p>
              <p className="text-[13px] text-[#475569]">{shot.subtext}</p>
            </div>

            {/* Layout & Conversion Rationale */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-[#E2E8F0]">
              <div>
                <p className="text-xs font-semibold text-[#0F172A] mb-1">Visual Layout</p>
                <p className="text-[13px] leading-relaxed text-[#475569]">
                  {shot.visualLayout}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#0F172A] mb-1">Why It Converts</p>
                <p className="text-[13px] leading-relaxed text-[#475569]">
                  {shot.whyItConverts}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
