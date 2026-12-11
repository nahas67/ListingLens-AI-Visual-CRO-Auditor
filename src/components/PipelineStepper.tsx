'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Circle, Loader2 } from 'lucide-react';
import type { AuditProgressState } from '@/src/types/audit';
import { formatLatency } from '@/src/utils/auditValidation';

interface PipelineStepperProps {
  progress: AuditProgressState;
  compact?: boolean;
}

const STAGE_METADATA: Array<{
  num: 1 | 2 | 3;
  title: string;
  subtitle: string;
}> = [
  {
    num: 1,
    title: 'Stage 1 · Vision Extractor',
    subtitle: 'Inspecting framing, text legibility & missing visual proof',
  },
  {
    num: 2,
    title: 'Stage 2 · CRO Strategist',
    subtitle: 'Scoring conversion rubric & ranking top 3 blockers',
  },
  {
    num: 3,
    title: 'Stage 3 · Creative Director',
    subtitle: 'Writing overlay rewrites & designer shot briefs',
  },
];

export function PipelineStepper({ progress, compact = false }: PipelineStepperProps) {
  return (
    <div
      className={`rounded-xl border border-[#E2E8F0] bg-slate-50/70 ${compact ? 'p-3.5' : 'p-5'}`}
      aria-live="polite"
      aria-label="Visual CRO Audit Pipeline Progress"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-[#0F172A] tracking-tight">
          Running 3-Stage Multi-Model Pipeline
        </span>
        <span className="text-[11px] font-mono tabular-nums text-[#475569]">
          {progress.activeStage ? `Step ${progress.activeStage} / 3` : 'Finalizing'}
        </span>
      </div>

      <ol className="space-y-2.5">
        {STAGE_METADATA.map((stage) => {
          const info = progress.stages[stage.num];
          const isRunning = info.status === 'running';
          const isCompleted = info.status === 'completed';
          const isError = info.status === 'error';

          return (
            <li
              key={stage.num}
              className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                isRunning
                  ? 'bg-white border border-slate-300'
                  : isCompleted
                    ? 'bg-white/60 border border-transparent'
                    : isError
                      ? 'bg-red-50 border border-red-200'
                      : 'border border-transparent opacity-65'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {isRunning && <Loader2 className="w-4 h-4 text-[#0F172A] animate-spin" />}
                {isCompleted && <CheckCircle2 className="w-4 h-4 text-[#059669]" />}
                {isError && <AlertCircle className="w-4 h-4 text-[#DC2626]" />}
                {info.status === 'idle' && <Circle className="w-4 h-4 text-slate-300" />}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0F172A] truncate">
                    {stage.title}
                  </p>
                  {typeof info.latencyMs === 'number' && (
                    <span className="text-[11px] font-mono tabular-nums text-[#475569] shrink-0">
                      {formatLatency(info.latencyMs)}
                    </span>
                  )}
                </div>

                {!compact && (
                  <p className="text-xs text-[#475569] mt-0.5">{stage.subtitle}</p>
                )}

                <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono text-[#475569]">
                  <span className="truncate">{info.model}</span>
                  {info.usedFallback && (
                    <span className="text-[#D97706] shrink-0">· fallback</span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
