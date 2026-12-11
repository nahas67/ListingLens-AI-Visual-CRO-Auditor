'use client';

import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, ImageOff, MinusCircle } from 'lucide-react';
import type { SlideBreakdownItem } from '@/src/types/audit';

interface SlideBreakdownProps {
  slides: Array<{ slideNumber: number; name: string; previewUrl: string }>;
  breakdowns: SlideBreakdownItem[];
}

export function SlideBreakdown({ slides, breakdowns }: SlideBreakdownProps) {
  const [copiedSlide, setCopiedSlide] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const handleCopyRewrite = async (item: SlideBreakdownItem) => {
    const text = `Headline: ${item.overlayCopyRewrite.headline}\nSubheadline: ${item.overlayCopyRewrite.subheadline}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedSlide(item.slideNumber);
    setTimeout(() => {
      setCopiedSlide((prev) => (prev === item.slideNumber ? null : prev));
    }, 2000);
  };

  return (
    <section aria-labelledby="slide-breakdown-heading" className="space-y-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h2
          id="slide-breakdown-heading"
          className="text-[15px] font-semibold text-[#0F172A] tracking-tight"
        >
          Slide-by-Slide Visual Breakdown
        </h2>
        <span className="text-xs font-mono tabular-nums text-[#475569]">
          {breakdowns.length} {breakdowns.length === 1 ? 'slide' : 'slides'} audited
        </span>
      </div>

      <div className="space-y-4">
        {breakdowns.map((item) => {
          const matchedSlide =
            slides.find((s) => s.slideNumber === item.slideNumber) ??
            slides[item.slideNumber - 1];
          const isCopied = copiedSlide === item.slideNumber;
          const imgFailed = failedImages[item.slideNumber];

          return (
            <article
              key={item.slideNumber}
              className="print-card bg-white border border-[#E2E8F0] rounded-xl p-5"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* Left Thumbnail */}
                <div className="md:col-span-4 space-y-2">
                  <div className="aspect-square rounded-lg border border-[#E2E8F0] bg-[#FAFAFA] overflow-hidden relative">
                    {matchedSlide?.previewUrl && !imgFailed ? (
                      <img
                        src={matchedSlide.previewUrl}
                        alt={`Audited Slide ${item.slideNumber}: ${matchedSlide.name}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [item.slideNumber]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[#94A3B8] p-4 text-center">
                        <ImageOff className="w-6 h-6 mb-1.5" />
                        <span className="text-xs">Slide {item.slideNumber} Preview</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#475569]">
                    <span className="font-mono font-medium text-[#0F172A]">
                      {item.slideNumber === 1 ? 'Slide 1 · Hero' : `Slide ${item.slideNumber}`}
                    </span>
                    {matchedSlide?.name && (
                      <span className="truncate max-w-[140px] text-[11px] text-[#94A3B8]">
                        {matchedSlide.name}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Critique & Rewrite */}
                <div className="md:col-span-8 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* What Works */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-[#059669] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>What Works</span>
                      </h3>
                      <ul className="space-y-1.5">
                        {item.whatWorks.map((point, idx) => (
                          <li
                            key={idx}
                            className="text-[13px] leading-relaxed text-[#475569] pl-3 relative before:content-[''] before:w-1 before:h-1 before:rounded-full before:bg-emerald-500 before:absolute before:left-0 before:top-2"
                          >
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* What Hurts Conversion */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-[#DC2626] flex items-center gap-1.5">
                        <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>What Hurts Conversion</span>
                      </h3>
                      <ul className="space-y-1.5">
                        {item.whatHurts.map((point, idx) => (
                          <li
                            key={idx}
                            className="text-[13px] leading-relaxed text-[#475569] pl-3 relative before:content-[''] before:w-1 before:h-1 before:rounded-full before:bg-red-500 before:absolute before:left-0 before:top-2"
                          >
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Highlighted Exact Overlay Copy Rewrite Box */}
                  <div className="rounded-lg bg-slate-50 border border-[#E2E8F0] p-4">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[11px] font-semibold tracking-tight text-[#0F172A]">
                        Exact Overlay Copy Rewrite
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopyRewrite(item)}
                        aria-label={`Copy overlay copy rewrite for Slide ${item.slideNumber}`}
                        className="no-print inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-white text-[11px] font-medium text-[#0F172A] hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-[#059669]" />
                            <span className="text-[#059669]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3 text-[#475569]" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-[15px] font-semibold text-[#0F172A] leading-snug">
                      “{item.overlayCopyRewrite.headline}”
                    </p>
                    <p className="text-[13px] text-[#475569] mt-1 leading-relaxed">
                      {item.overlayCopyRewrite.subheadline}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
