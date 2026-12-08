import { dexieProjectRepository } from '../../db';
import type { AspectRatio, Project, Scene, Shot } from '../../types';
import {
  DEFAULT_DRAWING_LAYERS,
  type DrawingData,
  type DrawingShape,
} from '../../types/drawing';
import { getAssetDefinition } from '../../utils/assetLibrary';
import {
  formatDuration,
  formatSceneSlugline,
  getAspectRatioNumber,
  getTotalDurationSeconds,
  getTotalShotsCount,
  renumberProject,
} from '../../utils/projectHelpers';
import { applySketchFilterToCanvas } from '../../utils/sketchFilter';
import {
  buildHatchSegments,
  buildTaperedStrokePolygon,
  buildWavyLinePoints,
} from '../../utils/strokeGeometry';

export type PdfExportScope =
  | { type: 'project' }
  | { type: 'scene'; sceneId: string }
  | { type: 'shots'; shotIds: string[] };

export type PdfLayoutPreset =
  | '2x3-landscape'
  | '3x2-portrait'
  | '1x1-large'
  | '1up-notes';

export interface PdfExportOptions {
  scope: PdfExportScope;
  layout: PdfLayoutPreset;
  includeScenePages: boolean;
}

interface ExportShotEntry {
  scene: Scene;
  shot: Shot;
}

interface ParsedDialogueLine {
  character?: string;
  spoken: string;
}

export function parseDialogueLines(rawDialogue: string): ParsedDialogueLine[] {
  return rawDialogue
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const match = /^([^:]{1,42}):\s*(.+)$/.exec(line);
      if (match && match[1] && match[2]) {
        const cleanSpoken = match[2].trim().replace(/^""(.*)""$/, '"$1"');
        return {
          character: match[1].trim(),
          spoken: cleanSpoken,
        };
      }
      return {
        spoken: line.replace(/^""(.*)""$/, '"$1"'),
      };
    });
}

function drawPolygon(ctx: CanvasRenderingContext2D, points: number[]): void {
  if (points.length < 4) return;
  ctx.beginPath();
  ctx.moveTo(points[0] ?? 0, points[1] ?? 0);
  for (let i = 2; i < points.length - 1; i += 2) {
    ctx.lineTo(points[i] ?? 0, points[i + 1] ?? 0);
  }
  ctx.closePath();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  strokeWidth: number,
  scaleFactor = 3.5,
): void {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = Math.max(14, strokeWidth * scaleFactor);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle - Math.PI / 6),
    y2 - headLen * Math.sin(angle - Math.PI / 6),
  );
  ctx.lineTo(
    x2 - headLen * Math.cos(angle + Math.PI / 6),
    y2 - headLen * Math.sin(angle + Math.PI / 6),
  );
  ctx.closePath();
  ctx.fill();
}

function drawShapeOnCanvas(
  ctx: CanvasRenderingContext2D,
  shape: DrawingShape,
  bgColor: string,
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = shape.opacity ?? 1;

  const hasOffset =
    shape.type === 'pencil' ||
    shape.type === 'hatch' ||
    shape.type === 'line' ||
    shape.type === 'arrow' ||
    shape.type === 'shade' ||
    shape.type === 'cameraArrow';

  if (hasOffset) {
    ctx.translate(shape.x ?? 0, shape.y ?? 0);
    if (shape.rotation) ctx.rotate((shape.rotation * Math.PI) / 180);
    if (shape.scaleX !== undefined || shape.scaleY !== undefined) {
      ctx.scale(shape.scaleX ?? 1, shape.scaleY ?? 1);
    }
  } else if (
    shape.type !== 'cameraBox' &&
    shape.type !== 'asset' &&
    shape.type !== 'lightShadow'
  ) {
    const ox = 'x' in shape && typeof shape.x === 'number' ? shape.x : 0;
    const oy = 'y' in shape && typeof shape.y === 'number' ? shape.y : 0;
    if (shape.rotation || shape.scaleX !== undefined || shape.scaleY !== undefined) {
      ctx.translate(ox, oy);
      if (shape.rotation) ctx.rotate((shape.rotation * Math.PI) / 180);
      ctx.scale(shape.scaleX ?? 1, shape.scaleY ?? 1);
      ctx.translate(-ox, -oy);
    }
  }

  switch (shape.type) {
    case 'pencil': {
      if (shape.isGradientWash && !shape.isEraser) {
        ctx.strokeStyle = shape.stroke;
        ctx.globalCompositeOperation = 'multiply';
        for (const mult of [2.1, 1.4, 0.8]) {
          ctx.globalAlpha = (shape.opacity ?? 0.45) * (mult === 2.1 ? 0.22 : mult === 1.4 ? 0.35 : 0.5);
          ctx.lineWidth = shape.strokeWidth * mult;
          ctx.beginPath();
          ctx.moveTo(shape.points[0] ?? 0, shape.points[1] ?? 0);
          for (let i = 2; i < shape.points.length - 1; i += 2) {
            ctx.lineTo(shape.points[i] ?? 0, shape.points[i + 1] ?? 0);
          }
          ctx.stroke();
        }
        break;
      }
      const poly = buildTaperedStrokePolygon(
        shape.points,
        shape.strokeWidth,
        shape.pressures,
      );
      if (poly.length < 4) break;
      if (shape.isEraser) {
        ctx.fillStyle = bgColor;
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = shape.stroke;
        if (shape.isMarker) {
          ctx.globalCompositeOperation = 'multiply';
        }
      }
      drawPolygon(ctx, poly);
      ctx.fill();
      break;
    }
    case 'hatch': {
      const segs = buildHatchSegments(
        shape.points,
        shape.strokeWidth,
        shape.spacing ?? 11,
        shape.hatchAngleDeg ?? -45,
      );
      ctx.strokeStyle = shape.stroke;
      ctx.lineWidth = Math.max(1.2, shape.strokeWidth * 0.28);
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of segs) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      break;
    }
    case 'lightShadow': {
      ctx.globalCompositeOperation = 'multiply';
      const grad = ctx.createLinearGradient(
        shape.lightX,
        shape.lightY,
        shape.targetX,
        shape.targetY,
      );
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.55, 'rgba(130,136,148,0.28)');
      grad.addColorStop(1, 'rgba(30,32,38,0.72)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, shape.width, shape.height);
      break;
    }
    case 'shade': {
      if (shape.points.length < 4) break;
      ctx.fillStyle = shape.fill;
      if (shape.isMultiply !== false) {
        ctx.globalCompositeOperation = 'multiply';
      }
      drawPolygon(ctx, shape.points);
      ctx.fill();
      break;
    }
    case 'line': {
      ctx.strokeStyle = shape.stroke;
      ctx.lineWidth = shape.strokeWidth;
      ctx.beginPath();
      ctx.moveTo(shape.points[0], shape.points[1]);
      ctx.lineTo(shape.points[2], shape.points[3]);
      ctx.stroke();
      break;
    }
    case 'arrow': {
      const [x1, y1, x2, y2] = shape.points;
      ctx.strokeStyle = shape.stroke;
      ctx.fillStyle = shape.stroke;
      ctx.lineWidth = shape.strokeWidth;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      drawArrowHead(ctx, x1, y1, x2, y2, shape.strokeWidth);
      break;
    }
    case 'cameraArrow': {
      const [x1, y1, x2, y2] = shape.points;
      if (shape.wavy) {
        const wavyPts = buildWavyLinePoints(x1, y1, x2, y2);
        if (shape.doubleLine) {
          ctx.strokeStyle = 'rgba(255,255,255,0.8)';
          ctx.lineWidth = shape.strokeWidth + 4;
          ctx.beginPath();
          ctx.moveTo(wavyPts[0] ?? x1, wavyPts[1] ?? y1);
          for (let i = 2; i < wavyPts.length - 1; i += 2) {
            ctx.lineTo(wavyPts[i] ?? x2, wavyPts[i + 1] ?? y2);
          }
          ctx.stroke();
        }
        ctx.strokeStyle = shape.stroke;
        ctx.fillStyle = shape.stroke;
        ctx.lineWidth = shape.strokeWidth;
        ctx.beginPath();
        ctx.moveTo(wavyPts[0] ?? x1, wavyPts[1] ?? y1);
        for (let i = 2; i < wavyPts.length - 1; i += 2) {
          ctx.lineTo(wavyPts[i] ?? x2, wavyPts[i + 1] ?? y2);
        }
        ctx.stroke();
        const prevX = wavyPts[wavyPts.length - 4] ?? x1;
        const prevY = wavyPts[wavyPts.length - 3] ?? y1;
        drawArrowHead(ctx, prevX, prevY, x2, y2, shape.strokeWidth, 4.2);
      } else {
        if (shape.doubleLine) {
          ctx.strokeStyle = 'rgba(255,255,255,0.75)';
          ctx.lineWidth = shape.strokeWidth + 4;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        ctx.strokeStyle = shape.stroke;
        ctx.fillStyle = shape.stroke;
        ctx.lineWidth = shape.strokeWidth;
        ctx.setLineDash([14, 8]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
        drawArrowHead(ctx, x1, y1, x2, y2, shape.strokeWidth, 4.2);
      }

      if (shape.label) {
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const bw = shape.label.length * 12 + 20;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = shape.stroke;
        ctx.lineWidth = 2;
        ctx.fillRect(mx - bw / 2, my - 14, bw, 24);
        ctx.strokeRect(mx - bw / 2, my - 14, bw, 24);
        ctx.fillStyle = shape.stroke;
        ctx.font = '700 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(shape.label, mx, my - 2);
      }
      break;
    }
    case 'cameraBox': {
      const scx = shape.startX + shape.startWidth / 2;
      const scy = shape.startY + shape.startHeight / 2;
      const ecx = shape.endX + shape.endWidth / 2;
      const ecy = shape.endY + shape.endHeight / 2;

      ctx.strokeStyle = shape.stroke;
      ctx.fillStyle = shape.stroke;
      ctx.lineWidth = shape.strokeWidth;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(shape.startX, shape.startY, shape.startWidth, shape.startHeight);
      ctx.setLineDash([]);
      ctx.strokeRect(shape.endX, shape.endY, shape.endWidth, shape.endHeight);

      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(shape.startX, shape.startY);
      ctx.lineTo(shape.endX, shape.endY);
      ctx.moveTo(shape.startX + shape.startWidth, shape.startY);
      ctx.lineTo(shape.endX + shape.endWidth, shape.endY);
      ctx.moveTo(shape.startX, shape.startY + shape.startHeight);
      ctx.lineTo(shape.endX, shape.endY + shape.endHeight);
      ctx.moveTo(shape.startX + shape.startWidth, shape.startY + shape.startHeight);
      ctx.lineTo(shape.endX + shape.endWidth, shape.endY + shape.endHeight);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.lineWidth = shape.strokeWidth;
      ctx.beginPath();
      ctx.moveTo(scx, scy);
      ctx.lineTo(ecx, ecy);
      ctx.stroke();
      drawArrowHead(ctx, scx, scy, ecx, ecy, shape.strokeWidth, 3.6);

      if (shape.label) {
        const bw = shape.label.length * 10 + 16;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = shape.stroke;
        ctx.lineWidth = 2;
        ctx.fillRect(shape.endX + 8, shape.endY + 8, bw, 24);
        ctx.strokeRect(shape.endX + 8, shape.endY + 8, bw, 24);
        ctx.fillStyle = shape.stroke;
        ctx.font = '700 13px sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(shape.label, shape.endX + 16, shape.endY + 20);
      }
      break;
    }
    case 'rectangle': {
      ctx.strokeStyle = shape.stroke;
      ctx.lineWidth = shape.strokeWidth;
      if (shape.fill) {
        ctx.fillStyle = shape.fill;
        ctx.fillRect(shape.x, shape.y, shape.width, shape.height);
      }
      ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
      break;
    }
    case 'circle': {
      ctx.strokeStyle = shape.stroke;
      ctx.lineWidth = shape.strokeWidth;
      ctx.beginPath();
      ctx.arc(shape.x, shape.y, shape.radius, 0, Math.PI * 2);
      if (shape.fill) {
        ctx.fillStyle = shape.fill;
        ctx.fill();
      }
      ctx.stroke();
      break;
    }
    case 'text': {
      ctx.fillStyle = shape.stroke;
      ctx.font = `600 ${shape.fontSize}px sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText(shape.text, shape.x, shape.y);
      break;
    }
    case 'asset': {
      const def = getAssetDefinition(shape.assetId);
      if (!def) break;
      const sx = shape.width / def.viewBoxSize;
      const sy = shape.height / def.viewBoxSize;
      ctx.translate(shape.x, shape.y);
      if (shape.rotation) ctx.rotate((shape.rotation * Math.PI) / 180);
      ctx.scale((shape.scaleX ?? 1) * sx, (shape.scaleY ?? 1) * sy);
      const elements =
        def.elements && def.elements.length > 0
          ? def.elements
          : def.paths.map((d) => ({
              d,
              fill: shape.fill ?? shape.stroke,
              stroke: shape.stroke,
              strokeWidth: 1.5,
              opacity: 1,
            }));
      for (const el of elements) {
        ctx.save();
        ctx.globalAlpha = (shape.opacity ?? 1) * (el.opacity ?? 1);
        const p2d = new Path2D(el.d);
        if (el.fill && el.fill !== 'none') {
          ctx.fillStyle = el.fill;
          ctx.fill(p2d);
        }
        if (el.stroke && el.stroke !== 'none') {
          ctx.strokeStyle = el.stroke;
          ctx.lineWidth = el.strokeWidth ?? 1.2;
          ctx.stroke(p2d);
        }
        ctx.restore();
      }
      break;
    }
  }

  ctx.restore();
}

function renderDrawingToHighResDataUrl(drawing: DrawingData): string | null {
  const pixelRatio = 2;
  const canvas = document.createElement('canvas');
  canvas.width = drawing.width * pixelRatio;
  canvas.height = drawing.height * pixelRatio;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(pixelRatio, pixelRatio);
  const bgColor = drawing.backgroundColor || '#f7f7f4';
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, drawing.width, drawing.height);

  const layers =
    drawing.layers && drawing.layers.length > 0 ? drawing.layers : DEFAULT_DRAWING_LAYERS;

  for (const layer of layers) {
    if (!layer.visible) continue;
    for (const shape of drawing.shapes) {
      if ((shape.layerId ?? 'characters') === layer.id) {
        drawShapeOnCanvas(ctx, shape, bgColor);
      }
    }
  }

  return canvas.toDataURL('image/jpeg', 0.92);
}

async function renderBlobToDataUrl(
  blob: Blob,
  aspectRatio: AspectRatio,
  sketchFilter: boolean,
): Promise<string | null> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = url;
    });

    const targetRatio = getAspectRatioNumber(aspectRatio);
    const outW = 1600;
    const outH = Math.round(outW / targetRatio);
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#f7f7f4';
    ctx.fillRect(0, 0, outW, outH);

    const scale = Math.min(outW / img.width, outH / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = (outW - drawW) / 2;
    const dy = (outH - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);

    if (sketchFilter) {
      const sketched = applySketchFilterToCanvas(canvas, outW, outH);
      return sketched.toDataURL('image/jpeg', 0.9);
    }

    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function resolveShotFrameDataUrl(
  shot: Shot,
  aspectRatio: AspectRatio,
): Promise<{ dataUrl: string; format: 'JPEG' } | null> {
  if (shot.imageId) {
    const stored = await dexieProjectRepository.getImage(shot.imageId);
    if (stored) {
      const dataUrl = await renderBlobToDataUrl(
        stored.blob,
        aspectRatio,
        Boolean(shot.sketchFilter),
      );
      if (dataUrl) return { dataUrl, format: 'JPEG' };
    }
  }
  if (shot.drawing && shot.drawing.shapes.length > 0) {
    const dataUrl = renderDrawingToHighResDataUrl(shot.drawing);
    if (dataUrl) return { dataUrl, format: 'JPEG' };
  }
  return null;
}

export function collectScopedShots(
  project: Project,
  scope: PdfExportScope,
): ExportShotEntry[] {
  const normalized = renumberProject(project);
  const entries: ExportShotEntry[] = [];
  if (scope.type === 'project') {
    for (const scene of normalized.scenes) {
      for (const shot of scene.shots) {
        entries.push({ scene, shot });
      }
    }
    return entries;
  }
  if (scope.type === 'scene') {
    const scene = normalized.scenes.find((s) => s.id === scope.sceneId);
    if (scene) {
      for (const shot of scene.shots) {
        entries.push({ scene, shot });
      }
    }
    return entries;
  }
  const idSet = new Set(scope.shotIds);
  for (const scene of normalized.scenes) {
    for (const shot of scene.shots) {
      if (idSet.has(shot.id)) {
        entries.push({ scene, shot });
      }
    }
  }
  return entries;
}

export interface PdfPageTask {
  kind: 'scene-divider' | 'shots';
  scene: Scene;
  items: ExportShotEntry[];
}

export function buildPdfPageTasks(
  entries: ExportShotEntry[],
  perPage: number,
  includeScenePages: boolean,
): PdfPageTask[] {
  const byScene = new Map<string, ExportShotEntry[]>();
  for (const entry of entries) {
    const list = byScene.get(entry.scene.id) ?? [];
    list.push(entry);
    byScene.set(entry.scene.id, list);
  }

  const tasks: PdfPageTask[] = [];
  for (const sceneEntries of byScene.values()) {
    const scene = sceneEntries[0]!.scene;
    if (includeScenePages) {
      tasks.push({ kind: 'scene-divider', scene, items: [] });
    }
    for (let i = 0; i < sceneEntries.length; i += perPage) {
      tasks.push({
        kind: 'shots',
        scene,
        items: sceneEntries.slice(i, i + perPage),
      });
    }
  }
  return tasks;
}

interface GridConfig {
  orientation: 'landscape' | 'portrait';
  cols: number;
  rows: number;
}

function getGridConfig(layout: PdfLayoutPreset): GridConfig {
  switch (layout) {
    case '2x3-landscape':
      return { orientation: 'landscape', cols: 3, rows: 2 };
    case '3x2-portrait':
      return { orientation: 'portrait', cols: 2, rows: 3 };
    case '1x1-large':
    case '1up-notes':
      return { orientation: 'landscape', cols: 1, rows: 1 };
  }
}

export async function exportStoryboardPdf(
  rawProject: Project,
  options: PdfExportOptions,
): Promise<void> {
  const project = renumberProject(rawProject);
  const entries = collectScopedShots(project, options.scope);
  if (entries.length === 0) {
    throw new Error('No shots match the selected export scope.');
  }

  const grid = getGridConfig(options.layout);
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: grid.orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  // Title Page
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  doc.setDrawColor(20, 20, 22);
  doc.setLineWidth(0.9);
  doc.line(margin, 28, pageWidth - margin, 28);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(165, 110, 35);
  doc.text('PRODUCTION STORYBOARD', margin, 23);

  doc.setTextColor(20, 20, 22);
  doc.setFontSize(28);
  doc.text(project.title.toUpperCase(), margin, 48, { maxWidth: pageWidth - margin * 2 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(80, 86, 98);
  const credits: string[] = [];
  if (project.director) credits.push(`Directed by ${project.director}`);
  if (project.writer) credits.push(`Written by ${project.writer}`);
  if (credits.length > 0) {
    doc.text(credits.join('   ·   '), margin, 60);
  }

  if (project.logline) {
    doc.setFontSize(11);
    doc.setTextColor(45, 48, 56);
    const loglineLines = doc.splitTextToSize(project.logline, pageWidth - margin * 2) as string[];
    doc.text(loglineLines, margin, 78);
  }

  doc.setDrawColor(215, 218, 224);
  doc.setLineWidth(0.4);
  doc.line(margin, pageHeight - 40, pageWidth - margin, pageHeight - 40);

  doc.setFontSize(9);
  doc.setTextColor(90, 96, 108);
  doc.text(
    `Format: ${project.format || 'Film'}   |   Aspect Ratio: ${project.aspectRatio}   |   Scenes: ${project.scenes.length}   |   Shots: ${entries.length}   |   Est. Runtime: ${formatDuration(getTotalDurationSeconds(project))}`,
    margin,
    pageHeight - 31,
  );
  doc.text(`Exported ${new Date().toLocaleDateString()}`, margin, pageHeight - 24);

  const perPage = grid.cols * grid.rows;
  const tasks = buildPdfPageTasks(entries, perPage, options.includeScenePages);
  const totalPages = tasks.length + 1;
  const ratio = getAspectRatioNumber(project.aspectRatio);

  const drawHeaderFooter = (pageNum: number, sceneLabel: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(25, 27, 32);
    doc.text(project.title.toUpperCase(), margin, 10.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(95, 100, 112);
    doc.text(sceneLabel, pageWidth - margin, 10.5, { align: 'right' });

    doc.setDrawColor(215, 218, 224);
    doc.setLineWidth(0.3);
    doc.line(margin, 13, pageWidth - margin, 13);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);

    doc.setFontSize(8);
    doc.setTextColor(115, 120, 132);
    doc.text(
      `Aspect ${project.aspectRatio} · ${getTotalShotsCount(project)} total shots · ${new Date().toLocaleDateString()}`,
      margin,
      pageHeight - 7,
    );
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - margin, pageHeight - 7, {
      align: 'right',
    });
  };

  const drawEmptyFramePlaceholder = (fx: number, fy: number, fw: number, fh: number) => {
    doc.setFillColor(248, 248, 246);
    doc.rect(fx, fy, fw, fh, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(156, 163, 175);
    doc.text('No image', fx + fw / 2, fy + fh / 2, {
      align: 'center',
      baseline: 'middle',
    });
  };

  const renderDialogueBlocks = (
    dialogue: string,
    x: number,
    startY: number,
    maxW: number,
    fontSize: number,
    lineH: number,
    maxBottomY: number,
  ): number => {
    const parsed = parseDialogueLines(dialogue);
    let cy = startY;
    doc.setFontSize(fontSize);

    for (const item of parsed) {
      if (cy + lineH > maxBottomY) break;
      if (item.character) {
        const prefix = `${item.character}: `;
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(20, 20, 22);
        const prefixW = doc.getTextWidth(prefix);

        if (prefixW < maxW * 0.55) {
          doc.text(prefix, x, cy);
          doc.setFont('helvetica', 'italic');
          doc.setTextColor(45, 48, 56);
          const firstAvail = Math.max(20, maxW - prefixW);
          const firstWrapped = doc.splitTextToSize(item.spoken, firstAvail) as string[];
          if (firstWrapped[0]) {
            doc.text(firstWrapped[0], x + prefixW, cy);
          }
          cy += lineH;
          const remainingText = firstWrapped.slice(1).join(' ');
          if (remainingText) {
            const restLines = doc.splitTextToSize(remainingText, maxW) as string[];
            for (const rl of restLines) {
              if (cy + lineH > maxBottomY) break;
              doc.text(rl, x, cy);
              cy += lineH;
            }
          }
        } else {
          doc.text(prefix, x, cy);
          cy += lineH;
          doc.setFont('helvetica', 'italic');
          doc.setTextColor(45, 48, 56);
          const spokenLines = doc.splitTextToSize(item.spoken, maxW) as string[];
          for (const sl of spokenLines) {
            if (cy + lineH > maxBottomY) break;
            doc.text(sl, x, cy);
            cy += lineH;
          }
        }
      } else {
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(45, 48, 56);
        const spokenLines = doc.splitTextToSize(item.spoken, maxW) as string[];
        for (const sl of spokenLines) {
          if (cy + lineH > maxBottomY) break;
          doc.text(sl, x, cy);
          cy += lineH;
        }
      }
    }
    return cy;
  };

  for (let tIdx = 0; tIdx < tasks.length; tIdx++) {
    const task = tasks[tIdx]!;
    doc.addPage();
    const pageNum = tIdx + 2;

    if (task.kind === 'scene-divider') {
      const sc = task.scene;
      drawHeaderFooter(pageNum, `Scene ${sc.number}`);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(165, 110, 35);
      doc.text(`SCENE ${sc.number}`, margin, 46);

      doc.setFontSize(22);
      doc.setTextColor(20, 20, 22);
      doc.text(sc.heading.toUpperCase(), margin, 58, { maxWidth: pageWidth - margin * 2 });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(80, 86, 98);
      doc.text(formatSceneSlugline(sc), margin, 70);

      let yCursor = 84;
      if (sc.description) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(35, 38, 46);
        const lines = doc.splitTextToSize(sc.description, pageWidth - margin * 2) as string[];
        doc.text(lines, margin, yCursor);
        yCursor += lines.length * 5.5 + 8;
      }
      if (sc.characters.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text('Characters: ', margin, yCursor);
        doc.setFont('helvetica', 'normal');
        doc.text(sc.characters.join(', '), margin + 24, yCursor);
        yCursor += 7;
      }
      if (sc.props.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text('Props: ', margin, yCursor);
        doc.setFont('helvetica', 'normal');
        doc.text(sc.props.join(', '), margin + 15, yCursor);
        yCursor += 7;
      }
      if (sc.notes) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9.5);
        doc.setTextColor(85, 90, 102);
        const noteLines = doc.splitTextToSize(`Notes: ${sc.notes}`, pageWidth - margin * 2) as string[];
        doc.text(noteLines, margin, yCursor + 4);
      }
      continue;
    }

    // Scene Banner at top of each scene's shot page
    const sceneHeaderLabel = `SCENE ${task.scene.number}: ${task.scene.heading.toUpperCase()}  ·  ${formatSceneSlugline(task.scene)}`;
    drawHeaderFooter(pageNum, `Scene ${task.scene.number}`);

    doc.setFillColor(244, 245, 248);
    doc.rect(margin, 15, pageWidth - margin * 2, 7.5, 'F');
    doc.setDrawColor(215, 218, 224);
    doc.rect(margin, 15, pageWidth - margin * 2, 7.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(25, 27, 32);
    doc.text(sceneHeaderLabel, margin + 2.5, 20);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 106, 118);
    doc.text(
      `${task.scene.shots.length} ${task.scene.shots.length === 1 ? 'shot' : 'shots'} in scene`,
      pageWidth - margin - 2.5,
      20,
      { align: 'right' },
    );

    const topY = 25;
    const bottomY = pageHeight - 13.5;
    const availW = pageWidth - margin * 2;
    const availH = bottomY - topY;

    if (options.layout === '1up-notes') {
      const entry = task.items[0]!;
      const leftW = availW * 0.61;
      const rightX = margin + leftW + 8;
      const rightW = availW - leftW - 8;

      let frameW = leftW;
      let frameH = frameW / ratio;
      if (frameH > availH - 12) {
        frameH = availH - 12;
        frameW = frameH * ratio;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(20, 20, 22);
      doc.text(
        `SHOT ${entry.scene.number}.${entry.shot.number}  —  ${entry.shot.shotType}`,
        margin,
        topY + 4.5,
      );

      const frameY = topY + 8;
      const resolved = await resolveShotFrameDataUrl(entry.shot, project.aspectRatio);
      if (resolved) {
        doc.addImage(resolved.dataUrl, resolved.format, margin, frameY, frameW, frameH);
      } else {
        drawEmptyFramePlaceholder(margin, frameY, frameW, frameH);
      }
      doc.setDrawColor(20, 20, 22);
      doc.setLineWidth(0.5);
      doc.rect(margin, frameY, frameW, frameH);

      let ny = frameY + 4;
      const writeBlock = (label: string, text: string) => {
        if (!text.trim()) return;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(165, 110, 35);
        doc.text(label.toUpperCase(), rightX, ny);
        ny += 4.3;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.2);
        doc.setTextColor(30, 32, 38);
        const lines = doc.splitTextToSize(text.trim(), rightW) as string[];
        doc.text(lines, rightX, ny);
        ny += lines.length * 4.4 + 4.5;
      };

      writeBlock(
        'Camera',
        `${entry.shot.angle} · ${entry.shot.lens || '—'} · ${entry.shot.movement} · ${entry.shot.duration}s`,
      );
      writeBlock('Action', entry.shot.action);

      if (entry.shot.dialogue.trim()) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(165, 110, 35);
        doc.text('DIALOGUE', rightX, ny);
        ny += 4.5;
        ny = renderDialogueBlocks(
          entry.shot.dialogue,
          rightX,
          ny,
          rightW,
          9.2,
          4.4,
          bottomY,
        );
        ny += 4;
      }

      writeBlock('Audio / SFX', entry.shot.sound);
      writeBlock('Director Notes', entry.shot.notes);
      continue;
    }

    // Grid Layouts: fit caption height dynamically to content so frames are as large as possible
    const colGap = 6;
    const rowGap = 6;
    const cardW = (availW - colGap * (grid.cols - 1)) / grid.cols;
    const cardH = (availH - rowGap * (grid.rows - 1)) / grid.rows;
    const headerH = 5.8;
    const fontSize = options.layout === '1x1-large' ? 9.5 : 7.2;
    const lineH = options.layout === '1x1-large' ? 4.3 : 3.2;
    const textW = cardW - 4;

    for (let idx = 0; idx < task.items.length; idx++) {
      const entry = task.items[idx]!;
      const col = idx % grid.cols;
      const row = Math.floor(idx / grid.cols);
      const x = margin + col * (cardW + colGap);
      const y = topY + row * (cardH + rowGap);

      // Pre-measure caption lines to size the frame dynamically
      doc.setFontSize(fontSize);
      const actionText = entry.shot.action.trim();
      const actionLines = actionText
        ? (doc.splitTextToSize(actionText, textW) as string[])
        : [];
      const dialogueParsed = parseDialogueLines(entry.shot.dialogue);
      let dialogueLineCount = 0;
      for (const dl of dialogueParsed) {
        const full = dl.character ? `${dl.character}: ${dl.spoken}` : dl.spoken;
        dialogueLineCount += (doc.splitTextToSize(full, textW) as string[]).length;
      }
      const notesLines =
        options.layout === '1x1-large' && entry.shot.notes.trim()
          ? (doc.splitTextToSize(`Notes: ${entry.shot.notes.trim()}`, textW) as string[])
          : [];

      const totalLines = actionLines.length + dialogueLineCount + notesLines.length;
      const rawCaptionH = totalLines > 0 ? totalLines * lineH + 3.5 : 4;
      const maxAllowedCaptionH = cardH * 0.34;
      const captionH = Math.min(rawCaptionH, maxAllowedCaptionH);

      const maxFrameW = cardW - 3;
      const maxFrameH = Math.max(cardH * 0.48, cardH - headerH - captionH - 3);
      let frameW = maxFrameW;
      let frameH = frameW / ratio;
      if (frameH > maxFrameH) {
        frameH = maxFrameH;
        frameW = frameH * ratio;
      }

      // Card outline
      doc.setDrawColor(215, 218, 224);
      doc.setLineWidth(0.3);
      doc.rect(x, y, cardW, cardH);

      // Shot header strip
      doc.setFillColor(246, 247, 249);
      doc.rect(x, y, cardW, headerH, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(options.layout === '1x1-large' ? 10 : 7.8);
      doc.setTextColor(20, 20, 22);
      doc.text(
        `${entry.scene.number}.${entry.shot.number}  ${entry.shot.shotType}`,
        x + 2,
        y + 4,
      );
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(options.layout === '1x1-large' ? 9 : 6.9);
      doc.setTextColor(90, 96, 108);
      doc.text(
        `${entry.shot.lens || '—'} · ${entry.shot.movement} · ${entry.shot.duration}s`,
        x + cardW - 2,
        y + 4,
        { align: 'right' },
      );

      // Enlarged Frame Image or "No image" placeholder
      const frameX = x + (cardW - frameW) / 2;
      const frameY = y + headerH + 1.5;
      const resolved = await resolveShotFrameDataUrl(entry.shot, project.aspectRatio);
      if (resolved) {
        doc.addImage(resolved.dataUrl, resolved.format, frameX, frameY, frameW, frameH);
      } else {
        drawEmptyFramePlaceholder(frameX, frameY, frameW, frameH);
      }
      doc.setDrawColor(20, 20, 22);
      doc.setLineWidth(0.45);
      doc.rect(frameX, frameY, frameW, frameH);

      // Caption area directly beneath frame
      let cy = frameY + frameH + 3.6;
      const maxBottomY = y + cardH - 1.5;

      if (actionLines.length > 0 && cy + lineH <= maxBottomY) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(fontSize);
        doc.setTextColor(30, 32, 38);
        for (const al of actionLines) {
          if (cy + lineH > maxBottomY) break;
          doc.text(al, x + 2, cy);
          cy += lineH;
        }
      }

      if (dialogueParsed.length > 0 && cy + lineH <= maxBottomY) {
        cy = renderDialogueBlocks(
          entry.shot.dialogue,
          x + 2,
          cy + 0.4,
          textW,
          fontSize,
          lineH,
          maxBottomY,
        );
      }

      if (notesLines.length > 0 && cy + lineH <= maxBottomY) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(fontSize - 0.5);
        doc.setTextColor(100, 106, 118);
        for (const nl of notesLines) {
          if (cy + lineH > maxBottomY) break;
          doc.text(nl, x + 2, cy);
          cy += lineH;
        }
      }
    }
  }

  const safeTitle = project.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`${safeTitle || 'storyboard'}-storyboard.pdf`);
}
