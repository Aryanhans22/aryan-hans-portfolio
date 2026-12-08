import { PortfolioData, ProjectFilterGroup, ProjectItem } from '../types/portfolio';

export const PROJECT_FILTER_CATEGORIES = [
  'All',
  'Websites',
  'Funnel & Landing Pages',
] as const;

export type ProjectFilterOption = (typeof PROJECT_FILTER_CATEGORIES)[number];

/**
 * Maps any project (including custom Admin labels such as "Doctor's Website" or
 * "Corporate Website") cleanly into the 2 public category filter tabs.
 */
export function resolveProjectFilterGroup(
  project: Pick<ProjectItem, 'filterGroup' | 'category' | 'title'>,
): ProjectFilterGroup {
  if (
    project.filterGroup === 'Websites' ||
    project.filterGroup === 'Funnel & Landing Pages'
  ) {
    return project.filterGroup;
  }
  const combined = `${project.category} ${project.title}`.toLowerCase();
  if (/\b(funnel|funnels|landing|landingpage|landingpages|vsl)\b/.test(combined)) {
    return 'Funnel & Landing Pages';
  }
  return 'Websites';
}

export interface PreparedUploadFile {
  blob: Blob;
  mimeType: string;
  fileName: string;
  size: number;
}

export function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(file);
  });
}

export function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    if (!dataUrl.startsWith('data:')) return null;
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx <= 0) return null;
    const header = dataUrl.slice(5, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    const isBase64 = header.endsWith(';base64');
    const mimeType = (isBase64 ? header.slice(0, -7) : header) || 'application/octet-stream';

    if (isBase64) {
      const binary = atob(body);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type: mimeType });
    }
    return new Blob([decodeURIComponent(body)], { type: mimeType });
  } catch {
    return null;
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Prepares an image for cloud Blob upload / IndexedDB storage.
 * Keeps SVGs and compact images (< 450 KB) untouched; encodes oversized raster
 * captures (such as full-page landing page screenshots) to sharp WebP Blobs
 * comfortably below the 5 MB serverless upload cap.
 */
export async function optimizeImageForStorage(file: File): Promise<PreparedUploadFile> {
  const maxDirectBytes = 3.8 * 1024 * 1024;
  if (file.type === 'image/svg+xml' || (file.size <= 450 * 1024 && file.type.startsWith('image/'))) {
    return {
      blob: file,
      mimeType: file.type || 'image/png',
      fileName: file.name,
      size: file.size,
    };
  }

  try {
    const rawDataUrl = await readFileAsDataUrl(file);
    const loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = rawDataUrl;
    });

    if (!loadedImg || !loadedImg.naturalWidth || !loadedImg.naturalHeight) {
      return {
        blob: file,
        mimeType: file.type || 'image/png',
        fileName: file.name,
        size: file.size,
      };
    }

    const maxWidth = 1440;
    const maxCanvasHeight = 14000;
    let scale = loadedImg.naturalWidth > maxWidth ? maxWidth / loadedImg.naturalWidth : 1;
    if (loadedImg.naturalHeight * scale > maxCanvasHeight) {
      scale = maxCanvasHeight / loadedImg.naturalHeight;
    }

    const targetWidth = Math.max(1, Math.round(loadedImg.naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(loadedImg.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        blob: file,
        mimeType: file.type || 'image/png',
        fileName: file.name,
        size: file.size,
      };
    }

    ctx.drawImage(loadedImg, 0, 0, targetWidth, targetHeight);

    let candidate = await canvasToBlob(canvas, 'image/webp', 0.85);
    if (candidate && candidate.size > maxDirectBytes) {
      candidate = await canvasToBlob(canvas, 'image/webp', 0.72);
    }
    if (candidate && (candidate.size < file.size || file.size > maxDirectBytes)) {
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload';
      return {
        blob: candidate,
        mimeType: candidate.type || 'image/webp',
        fileName: `${baseName}.webp`,
        size: candidate.size,
      };
    }
  } catch {
    // Fall through to original file
  }

  return {
    blob: file,
    mimeType: file.type || 'image/png',
    fileName: file.name,
    size: file.size,
  };
}

/**
 * Legacy helper returning a compressed data URL for IndexedDB / offline previews.
 */
export async function optimizeImageUpload(file: File): Promise<string> {
  const prepared = await optimizeImageForStorage(file);
  return readFileAsDataUrl(prepared.blob);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function downloadJson(data: PortfolioData, filename = 'aryan-hans-portfolio-config.json'): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function triggerResumeDownload(fileUrl: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = fileUrl;
  link.download = fileName || 'Aryan-Hans-Resume.pdf';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function isValidUrl(value: string): boolean {
  if (!value || !value.trim()) return false;
  const trimmed = value.trim();
  if (trimmed.startsWith('mailto:') || trimmed.startsWith('tel:')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
