'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  AuditProgressState,
  PlatformType,
  ProductContext,
  UploadedSlide,
} from '@/src/types/audit';
import { MAX_SLIDES, processUploadedFiles } from '@/src/utils/imageProcessor';
import { PipelineStepper } from './PipelineStepper';

interface InputRailProps {
  slides: UploadedSlide[];
  productContext: ProductContext;
  progress: AuditProgressState;
  errorMessage: string | null;
  onSlidesChange: (slides: UploadedSlide[]) => void;
  onProductContextChange: (context: ProductContext) => void;
  onRunAudit: () => void;
  onLoadSample: () => void;
  onClearAll: () => void;
  onNoticeError: (msg: string | null) => void;
}

const PLATFORMS: PlatformType[] = ['Shopify', 'Amazon', 'D2C'];

export function InputRail({
  slides,
  productContext,
  progress,
  errorMessage,
  onSlidesChange,
  onProductContextChange,
  onRunAudit,
  onLoadSample,
  onClearAll,
  onNoticeError,
}: InputRailProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsProcessingFiles(true);
    onNoticeError(null);
    try {
      const { slides: newSlides, errors } = await processUploadedFiles(fileList, slides.length);
      if (newSlides.length > 0) {
        onSlidesChange([...slides, ...newSlides]);
      }
      if (errors.length > 0) {
        onNoticeError(errors.join(' '));
      }
    } finally {
      setIsProcessingFiles(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (progress.isRunning) return;
    void handleFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!progress.isRunning && !isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleMoveSlide = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= slides.length) return;
    const updated = [...slides];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);
    onSlidesChange(updated);
  };

  const handleRemoveSlide = (index: number) => {
    const updated = slides.filter((_, idx) => idx !== index);
    onSlidesChange(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRunAudit();
  };

  return (
    <aside className="no-print lg:col-span-4 lg:sticky lg:top-[4.5rem] lg:max-h-[calc(100vh-5.5rem)] lg:overflow-y-auto self-start">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 space-y-4"
        noValidate
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-[15px] font-semibold text-[#0F172A] tracking-tight">
              Listing Gallery Audit
            </h1>
            <p className="text-xs text-[#475569] mt-0.5">
              Upload 1–6 listing photos to diagnose conversion leaks
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#475569] shrink-0">
            {slides.length}/{MAX_SLIDES}
          </span>
        </div>

        {/* Multi-Image Dropzone */}
        <div className="space-y-3">
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`relative rounded-xl border border-dashed transition-colors p-4 text-center ${
              isDragging
                ? 'border-[#0F172A] bg-slate-50'
                : 'border-slate-300 bg-[#FAFAFA] hover:border-slate-400'
            } ${slides.length >= MAX_SLIDES ? 'opacity-60' : ''}`}
          >
            <input
              ref={fileInputRef}
              id="listing-images-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={progress.isRunning || slides.length >= MAX_SLIDES}
              onChange={(e) => void handleFiles(e.target.files)}
              className="sr-only"
            />
            <button
              type="button"
              disabled={progress.isRunning || slides.length >= MAX_SLIDES}
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex flex-col items-center justify-center py-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-lg disabled:cursor-not-allowed"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white border border-[#E2E8F0] text-[#0F172A] mb-2">
                {slides.length > 0 ? (
                  <ImagePlus className="w-4 h-4" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
              </span>
              <span className="text-[13px] font-medium text-[#0F172A]">
                {isProcessingFiles
                  ? 'Compressing images…'
                  : slides.length >= MAX_SLIDES
                    ? 'Maximum 6 slides uploaded'
                    : 'Drop product photos or click to browse'}
              </span>
              <span className="text-[11px] text-[#475569] mt-0.5">
                JPG, PNG, or WEBP · Auto-resized to 1600px JPEG
              </span>
            </button>
          </div>

          {/* Thumbnail Grid */}
          {slides.length > 0 && (
            <div
              className="grid grid-cols-2 sm:grid-cols-3 gap-2"
              data-testid="uploaded-slides-grid"
            >
              {slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className="group relative rounded-lg border border-[#E2E8F0] bg-[#FAFAFA] overflow-hidden"
                >
                  <div className="aspect-square relative bg-slate-100 overflow-hidden">
                    <img
                      src={slide.previewUrl}
                      alt={`Slide ${idx + 1}: ${slide.name}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent px-1.5 py-1 flex items-center justify-between">
                      <span className="text-[10px] font-mono font-medium text-white truncate">
                        {idx === 0 ? 'Slide 1: Hero' : `Slide ${idx + 1}`}
                      </span>
                    </div>
                  </div>

                  {/* Reorder & Remove Controls */}
                  <div className="flex items-center justify-between gap-0.5 px-1 py-0.5 bg-white border-t border-[#E2E8F0]">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={progress.isRunning || idx === 0}
                        onClick={() => handleMoveSlide(idx, -1)}
                        aria-label={`Move Slide ${idx + 1} left`}
                        className="p-1 rounded text-[#475569] hover:text-[#0F172A] hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={progress.isRunning || idx === slides.length - 1}
                        onClick={() => handleMoveSlide(idx, 1)}
                        aria-label={`Move Slide ${idx + 1} right`}
                        className="p-1 rounded text-[#475569] hover:text-[#0F172A] hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={progress.isRunning}
                      onClick={() => handleRemoveSlide(idx)}
                      aria-label={`Remove Slide ${idx + 1}`}
                      className="p-1 rounded text-[#475569] hover:text-[#DC2626] hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product Context Fields */}
        <div className="space-y-3.5 pt-1 border-t border-[#E2E8F0]">
          <div>
            <label
              htmlFor="product-name-input"
              className="block text-xs font-medium text-[#0F172A] mb-1.5"
            >
              Product Name &amp; Category
            </label>
            <input
              id="product-name-input"
              type="text"
              value={productContext.productName}
              disabled={progress.isRunning}
              onChange={(e) =>
                onProductContextChange({ ...productContext, productName: e.target.value })
              }
              placeholder="e.g., Veloce Titanium Travel Tumbler (16oz)"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] disabled:bg-slate-50 transition-colors"
            />
          </div>

          <div className="grid grid-cols-12 gap-2.5">
            <div className="col-span-4">
              <label
                htmlFor="product-price-input"
                className="block text-xs font-medium text-[#0F172A] mb-1.5"
              >
                Price
              </label>
              <input
                id="product-price-input"
                type="text"
                value={productContext.price}
                disabled={progress.isRunning}
                onChange={(e) =>
                  onProductContextChange({ ...productContext, price: e.target.value })
                }
                placeholder="$39"
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-[13px] font-mono tabular-nums text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] disabled:bg-slate-50 transition-colors"
              />
            </div>

            <div className="col-span-8">
              <span className="block text-xs font-medium text-[#0F172A] mb-1.5">
                Platform
              </span>
              <div
                role="group"
                aria-label="Target e-commerce platform"
                className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 border border-[#E2E8F0]"
              >
                {PLATFORMS.map((platform) => {
                  const active = productContext.platform === platform;
                  return (
                    <button
                      key={platform}
                      type="button"
                      disabled={progress.isRunning}
                      aria-pressed={active}
                      onClick={() =>
                        onProductContextChange({ ...productContext, platform })
                      }
                      className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#0F172A] shadow-xs'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {platform}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="target-buyer-input"
              className="block text-xs font-medium text-[#0F172A] mb-1.5"
            >
              Target Buyer <span className="text-[#94A3B8] font-normal">(optional)</span>
            </label>
            <input
              id="target-buyer-input"
              type="text"
              value={productContext.targetBuyer}
              disabled={progress.isRunning}
              onChange={(e) =>
                onProductContextChange({ ...productContext, targetBuyer: e.target.value })
              }
              placeholder="e.g., Busy commuters & specialty coffee drinkers"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] disabled:bg-slate-50 transition-colors"
            />
          </div>
        </div>

        {/* Inline Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800"
          >
            <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        )}

        {/* Primary Action or Live Pipeline Stepper */}
        <div className="space-y-2.5">
          {progress.isRunning ? (
            <PipelineStepper progress={progress} compact />
          ) : (
            <button
              type="submit"
              disabled={isProcessingFiles}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F172A] text-white text-[13px] font-medium hover:bg-slate-800 disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run Visual CRO Audit</span>
            </button>
          )}

          {/* Quick Demo Link + Reset */}
          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              disabled={progress.isRunning}
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] disabled:opacity-40 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Load Sample Audit</span>
            </button>

            {slides.length > 0 && !progress.isRunning && (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#0F172A] transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      </form>
    </aside>
  );
}
