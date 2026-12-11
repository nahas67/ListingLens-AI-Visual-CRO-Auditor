import type { UploadedSlide } from '../types/audit';

export const MAX_SLIDES = 6;
export const MAX_IMAGE_WIDTH = 1600;
export const JPEG_QUALITY = 0.85;

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export interface ProcessedImageResult {
  slides: UploadedSlide[];
  errors: string[];
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image file.'));
    img.src = src;
  });
}

function drawResizedToJpeg(img: HTMLImageElement): {
  dataUrl: string;
  base64Data: string;
  width: number;
  height: number;
  sizeBytes: number;
} {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  let targetW = naturalW;
  let targetH = naturalH;

  if (naturalW > MAX_IMAGE_WIDTH) {
    const ratio = MAX_IMAGE_WIDTH / naturalW;
    targetW = MAX_IMAGE_WIDTH;
    targetH = Math.max(1, Math.round(naturalH * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable in this browser.');
  }

  // Fill white background before JPEG encoding so transparent PNGs/WEBPs don't turn black
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  const commaIdx = dataUrl.indexOf(',');
  const base64Data = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const sizeBytes = Math.round((base64Data.length * 3) / 4);

  return {
    dataUrl,
    base64Data,
    width: targetW,
    height: targetH,
    sizeBytes,
  };
}

export async function processUploadedFiles(
  fileList: FileList | File[],
  existingCount: number
): Promise<ProcessedImageResult> {
  const files = Array.from(fileList);
  const slides: UploadedSlide[] = [];
  const errors: string[] = [];

  const remainingSlots = Math.max(0, MAX_SLIDES - existingCount);
  if (remainingSlots === 0) {
    errors.push(`Maximum of ${MAX_SLIDES} images reached. Remove a slide to upload another.`);
    return { slides, errors };
  }

  if (files.length > remainingSlots) {
    errors.push(
      `Only ${remainingSlots} additional image${remainingSlots === 1 ? '' : 's'} can be added (max ${MAX_SLIDES} total). Extra files were skipped.`
    );
  }

  const filesToProcess = files.slice(0, remainingSlots);

  for (const file of filesToProcess) {
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      errors.push(`"${file.name}" was skipped — only JPG, PNG, and WEBP images are supported.`);
      continue;
    }

    if (file.size > 20 * 1024 * 1024) {
      errors.push(`"${file.name}" exceeds the 20MB per-file size limit.`);
      continue;
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadImageElement(objectUrl);
      const encoded = drawResizedToJpeg(img);
      slides.push({
        id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        previewUrl: encoded.dataUrl,
        base64Data: encoded.base64Data,
        mimeType: 'image/jpeg',
        width: encoded.width,
        height: encoded.height,
        sizeBytes: encoded.sizeBytes,
      });
    } catch {
      errors.push(`Could not process "${file.name}". Please ensure it is a valid image.`);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  return { slides, errors };
}

/**
 * Ensures any preloaded public image URL (such as the sample product slides)
 * is compressed via HTML5 Canvas into JPEG base64 before sending to AI providers.
 */
export async function ensureSlideBase64(slide: UploadedSlide): Promise<UploadedSlide> {
  if (slide.base64Data && slide.base64Data.length > 0) {
    return slide;
  }
  const img = await loadImageElement(slide.previewUrl);
  const encoded = drawResizedToJpeg(img);
  return {
    ...slide,
    base64Data: encoded.base64Data,
    mimeType: 'image/jpeg',
    width: encoded.width,
    height: encoded.height,
    sizeBytes: encoded.sizeBytes,
  };
}
