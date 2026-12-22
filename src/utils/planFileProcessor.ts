import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ProcessedPlanPage {
  pageNumber: number;
  totalPages: number;
  renderedPages: number;
  wasTruncated: boolean;
  dataUrl: string;
  thumbnailDataUrl: string;
  width: number;
  height: number;
  textHint?: string;
}

export interface ProcessPlanOptions {
  maxPdfPages?: number;
  onProgress?: (info: {
    fileName: string;
    pageNumber: number;
    totalPages: number;
  }) => void;
}

const MAX_DIMENSION_PX = 1680;
const JPEG_QUALITY = 0.78;
const THUMB_MAX_WIDTH = 320;
const THUMB_QUALITY = 0.62;
export const DEFAULT_MAX_PDF_PAGES = 20;

function makeThumbnailDataUrl(canvas: HTMLCanvasElement): string {
  const srcW = canvas.width;
  const srcH = canvas.height;
  const scale = Math.min(1, THUMB_MAX_WIDTH / Math.max(srcW, srcH));
  const thumb = document.createElement('canvas');
  thumb.width = Math.max(1, Math.round(srcW * scale));
  thumb.height = Math.max(1, Math.round(srcH * scale));
  const ctx = thumb.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, thumb.width, thumb.height);
  ctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
  return thumb.toDataURL('image/jpeg', THUMB_QUALITY);
}

function compressCanvasToPageMedia(canvas: HTMLCanvasElement): {
  dataUrl: string;
  thumbnailDataUrl: string;
  width: number;
  height: number;
} {
  const srcW = canvas.width;
  const srcH = canvas.height;
  const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(srcW, srcH));

  let targetCanvas = canvas;
  if (scale < 1) {
    const resized = document.createElement('canvas');
    resized.width = Math.max(1, Math.round(srcW * scale));
    resized.height = Math.max(1, Math.round(srcH * scale));
    const ctx = resized.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, resized.width, resized.height);
      ctx.drawImage(canvas, 0, 0, resized.width, resized.height);
      targetCanvas = resized;
    }
  }

  return {
    dataUrl: targetCanvas.toDataURL('image/jpeg', JPEG_QUALITY),
    thumbnailDataUrl: makeThumbnailDataUrl(targetCanvas),
    width: targetCanvas.width,
    height: targetCanvas.height,
  };
}

async function processImageFile(file: File): Promise<ProcessedPlanPage[]> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the uploaded image file.'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable in this browser.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    return [
      {
        pageNumber: 1,
        totalPages: 1,
        renderedPages: 1,
        wasTruncated: false,
        dataUrl: canvas.toDataURL('image/jpeg', JPEG_QUALITY),
        thumbnailDataUrl: makeThumbnailDataUrl(canvas),
        width: canvas.width,
        height: canvas.height,
      },
    ];
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function extractPageTextHint(page: pdfjsLib.PDFPageProxy): Promise<string> {
  try {
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item && typeof item.str === 'string' ? item.str.trim() : ''))
      .filter(Boolean);
    return strings.slice(0, 80).join(' ');
  } catch {
    return '';
  }
}

async function processPdfFile(
  file: File,
  options?: ProcessPlanOptions
): Promise<ProcessedPlanPage[]> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  const maxPages = options?.maxPdfPages ?? DEFAULT_MAX_PDF_PAGES;
  const pageCount = Math.min(pdf.numPages, maxPages);
  const wasTruncated = pdf.numPages > pageCount;
  const pages: ProcessedPlanPage[] = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum += 1) {
    options?.onProgress?.({
      fileName: file.name,
      pageNumber: pageNum,
      totalPages: pageCount,
    });

    const page = await pdf.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    const renderScale = Math.min(
      2.5,
      Math.max(1.4, MAX_DIMENSION_PX / Math.max(baseViewport.width, baseViewport.height))
    );
    const viewport = page.getViewport({ scale: renderScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable for PDF rendering.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
      canvas,
    }).promise;

    const media = compressCanvasToPageMedia(canvas);
    const textHint = await extractPageTextHint(page);

    pages.push({
      ...media,
      pageNumber: pageNum,
      totalPages: pdf.numPages,
      renderedPages: pageCount,
      wasTruncated,
      textHint,
    });
  }

  return pages;
}

export async function processPlanUploadFile(
  file: File,
  options?: ProcessPlanOptions
): Promise<ProcessedPlanPage[]> {
  const lower = file.name.toLowerCase();
  if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
    return processPdfFile(file, options);
  }
  if (
    file.type.startsWith('image/') ||
    lower.endsWith('.png') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.webp')
  ) {
    return processImageFile(file);
  }
  throw new Error('Unsupported file format. Please upload a PNG, JPG, WebP, or PDF design sheet.');
}
