/**
 * Converts an image source (HTMLImageElement or Blob) into a high-contrast
 * edge-enhanced grayscale pencil-sketch data URL locally using HTML5 Canvas.
 */
export function applySketchFilterToCanvas(
  source: HTMLImageElement | HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
): HTMLCanvasElement {
  const w = Math.max(1, Math.round(targetWidth));
  const h = Math.max(1, Math.round(targetHeight));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return outCanvas;

  // Draw grayscale base
  outCtx.fillStyle = '#f7f5f0';
  outCtx.fillRect(0, 0, w, h);
  outCtx.drawImage(source, 0, 0, w, h);

  const imgData = outCtx.getImageData(0, 0, w, h);
  const src = imgData.data;
  const gray = new Float32Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    const r = src[idx] ?? 0;
    const g = src[idx + 1] ?? 0;
    const b = src[idx + 2] ?? 0;
    gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  // Sobel edge detection blended with high-contrast tonal paper shading
  const out = imgData.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const pIdx = idx * 4;

      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        out[pIdx] = 247;
        out[pIdx + 1] = 245;
        out[pIdx + 2] = 240;
        out[pIdx + 3] = 255;
        continue;
      }

      const tl = gray[(y - 1) * w + (x - 1)] ?? 0;
      const tc = gray[(y - 1) * w + x] ?? 0;
      const tr = gray[(y - 1) * w + (x + 1)] ?? 0;
      const ml = gray[y * w + (x - 1)] ?? 0;
      const mc = gray[y * w + x] ?? 0;
      const mr = gray[y * w + (x + 1)] ?? 0;
      const bl = gray[(y + 1) * w + (x - 1)] ?? 0;
      const bc = gray[(y + 1) * w + x] ?? 0;
      const br = gray[(y + 1) * w + (x + 1)] ?? 0;

      const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const edge = Math.min(255, Math.hypot(gx, gy) * 0.85);

      // Quantize subtle paper tone for mid-shadows + crisp graphite edge
      const tone = mc < 65 ? 165 : mc < 130 ? 222 : 247;
      const ink = Math.max(18, Math.round(tone - edge * 0.95));

      // Warm paper-white tint
      out[pIdx] = Math.min(247, ink);
      out[pIdx + 1] = Math.min(245, Math.round(ink * 0.992));
      out[pIdx + 2] = Math.min(240, Math.round(ink * 0.972));
      out[pIdx + 3] = 255;
    }
  }

  outCtx.putImageData(imgData, 0, 0);
  return outCanvas;
}

const sketchUrlCache = new Map<string, string>();

export async function renderSketchUrlFromObjectUrl(
  cacheKey: string,
  objectUrl: string,
): Promise<string> {
  const cached = sketchUrlCache.get(cacheKey);
  if (cached) return cached;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to load image for sketch filter.'));
    el.src = objectUrl;
  });

  const maxDim = 900;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = applySketchFilterToCanvas(
    img,
    Math.round(img.width * scale),
    Math.round(img.height * scale),
  );
  const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
  sketchUrlCache.set(cacheKey, dataUrl);
  return dataUrl;
}

