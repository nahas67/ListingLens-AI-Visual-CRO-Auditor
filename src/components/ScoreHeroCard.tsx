'use client';

import React from 'react';
import type { Stage2StrategyOutput } from '@/src/types/audit';
import { getScoreTier } from '@/src/utils/auditValidation';

interface ScoreHeroCardProps {
  strategy: Stage2StrategyOutput;
}

const RUBRIC_ITEMS: Array<{
  key: keyof Stage2StrategyOutput['rubricScores'];
  label: string;
}> = [
  { key: 'mobileReadability', label: 'Mobile Readability' },
  { key: 'heroClarity', label: 'Hero Clarity' },
  { key: 'trustAndProof', label: 'Trust & Proof' },
  { key: 'benefitHierarchy', label: 'Benefit Hierarchy' },
  { key: 'visualPolish', label: 'Visual Polish' },
];

export function ScoreHeroCard({ strategy }: ScoreHeroCardProps) {
  const { overallScore, verdict, rubricScores } = strategy;
  const overallTier = getScoreTier(overallScore);

  const radius = 50;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, overallScore));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <section
      aria-labelledby="cro-score-heading"
      className="print-card bg-white border border-[#E2E8F0] rounded-xl p-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Left: Circular Score Ring + Verdict */}
        <div className="md:col-span-5 flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-start gap-4 md:pr-4 md:border-r md:border-[#E2E8F0]">
          <div className="flex items-center gap-4">
            <div className="relative w-28 h-28 shrink-0">
              <svg
                viewBox="0 0 120 120"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label={`Overall visual CRO score: ${overallScore} out of 100 (${overallTier.label})`}
              >
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth={strokeWidth}
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={overallTier.hex}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold font-mono tabular-nums text-[#0F172A] leading-none">
                  {overallScore}
                </span>
                <span className="text-[11px] font-mono text-[#94A3B8] mt-1">/100</span>
              </div>
            </div>

            <div>
              <h2
                id="cro-score-heading"
                className="text-sm font-semibold text-[#0F172A] tracking-tight"
              >
                Visual CRO Score
              </h2>
              <p className={`text-xs font-semibold mt-1 ${overallTier.textClass}`}>
                {overallTier.label}
              </p>
              <p className="text-[11px] text-[#94A3B8] mt-0.5">
                Mobile-first benchmark
              </p>
            </div>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[#475569]">
            {verdict}
          </p>
        </div>

        {/* Right: 5 Rubric Horizontal Bars */}
        <div className="md:col-span-7 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#0F172A]">
              5-Dimension Conversion Rubric
            </span>
            <span className="text-[11px] font-mono text-[#94A3B8]">
              0–100 Scale
            </span>
          </div>

          <div className="space-y-3">
            {RUBRIC_ITEMS.map((item) => {
              const value = rubricScores[item.key];
              const tier = getScoreTier(value);
              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#0F172A]">{item.label}</span>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className={`text-[11px] font-medium ${tier.textClass}`}>
                        {tier.label}
                      </span>
                      <span className="text-[#0F172A] font-semibold w-8 text-right">
                        {value}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-500 ease-out ${tier.barClass}`}
                      style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
