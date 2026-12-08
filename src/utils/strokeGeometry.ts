export interface Point2D {
  x: number;
  y: number;
  pressure: number;
}

/**
 * Chaikin corner-cutting smoothing on flat [x0, y0, x1, y1, ...] points + pressures.
 */
export function smoothStrokePoints(
  flatPoints: number[],
  pressures?: number[],
  iterations = 2,
): Point2D[] {
  const count = Math.floor(flatPoints.length / 2);
  if (count === 0) return [];

  let pts: Point2D[] = [];
  for (let i = 0; i < count; i++) {
    const x = flatPoints[i * 2] ?? 0;
    const y = flatPoints[i * 2 + 1] ?? 0;
    const p = pressures?.[i] ?? 0.5;
    pts.push({ x, y, pressure: p });
  }

  if (pts.length <= 2) return pts;

  for (let iter = 0; iter < iterations; iter++) {
    const next: Point2D[] = [pts[0]!];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      next.push({
        x: a.x * 0.75 + b.x * 0.25,
        y: a.y * 0.75 + b.y * 0.25,
        pressure: a.pressure * 0.75 + b.pressure * 0.25,
      });
      next.push({
        x: a.x * 0.25 + b.x * 0.75,
        y: a.y * 0.25 + b.y * 0.75,
        pressure: a.pressure * 0.25 + b.pressure * 0.75,
      });
    }
    next.push(pts[pts.length - 1]!);
    pts = next;
  }

  return pts;
}

/**
 * Builds a closed variable-width outline polygon [x0,y0, x1,y1, ...]
 * with smooth pressure/velocity taper and rounded end caps.
 */
export function buildTaperedStrokePolygon(
  flatPoints: number[],
  baseWidth: number,
  pressures?: number[],
): number[] {
  const pts = smoothStrokePoints(flatPoints, pressures, 2);
  if (pts.length === 0) return [];

  if (pts.length === 1) {
    const p = pts[0]!;
    const r = Math.max(0.8, baseWidth * (0.35 + p.pressure * 0.65) * 0.5);
    const circlePts: number[] = [];
    for (let a = 0; a < 10; a++) {
      const theta = (a / 10) * Math.PI * 2;
      circlePts.push(p.x + Math.cos(theta) * r, p.y + Math.sin(theta) * r);
    }
    return circlePts;
  }

  const leftSide: Array<{ x: number; y: number }> = [];
  const rightSide: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i]!;
    const prev = pts[Math.max(0, i - 1)]!;
    const next = pts[Math.min(pts.length - 1, i + 1)]!;

    let dx = next.x - prev.x;
    let dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;

    // Normal perpendicular to tangent
    const nx = -dy;
    const ny = dx;

    // Natural taper at very start and very end of stroke + stylus pressure
    const t = i / (pts.length - 1);
    const endTaper = Math.min(1, Math.min(t * 7, (1 - t) * 7) * 0.65 + 0.35);
    const pressureFactor = 0.35 + Math.max(0.08, Math.min(1, curr.pressure)) * 0.8;
    const radius = Math.max(0.6, baseWidth * 0.5 * endTaper * pressureFactor);

    leftSide.push({ x: curr.x + nx * radius, y: curr.y + ny * radius });
    rightSide.push({ x: curr.x - nx * radius, y: curr.y - ny * radius });
  }

  const polygon: number[] = [];
  for (const pt of leftSide) {
    polygon.push(Number(pt.x.toFixed(1)), Number(pt.y.toFixed(1)));
  }

  // Round cap at end
  const last = pts[pts.length - 1]!;
  const lastL = leftSide[leftSide.length - 1]!;
  const lastR = rightSide[rightSide.length - 1]!;
  const endMidX = (lastL.x + lastR.x) / 2;
  const endMidY = (lastL.y + lastR.y) / 2;
  const endR = Math.hypot(lastL.x - endMidX, lastL.y - endMidY);
  if (endR > 0.5) {
    const prev = pts[pts.length - 2]!;
    const dir = Math.atan2(last.y - prev.y, last.x - prev.x);
    for (let s = 1; s <= 3; s++) {
      const ang = dir - Math.PI / 2 + (s / 4) * Math.PI;
      polygon.push(
        Number((last.x + Math.cos(ang) * endR).toFixed(1)),
        Number((last.y + Math.sin(ang) * endR).toFixed(1)),
      );
    }
  }

  for (let i = rightSide.length - 1; i >= 0; i--) {
    const pt = rightSide[i]!;
    polygon.push(Number(pt.x.toFixed(1)), Number(pt.y.toFixed(1)));
  }

  // Round cap at start
  const first = pts[0]!;
  const firstL = leftSide[0]!;
  const firstR = rightSide[0]!;
  const startR = Math.hypot(firstL.x - firstR.x, firstL.y - firstR.y) / 2;
  if (startR > 0.5) {
    const next = pts[1]!;
    const dir = Math.atan2(next.y - first.y, next.x - first.x);
    for (let s = 1; s <= 3; s++) {
      const ang = dir + Math.PI / 2 + (s / 4) * Math.PI;
      polygon.push(
        Number((first.x + Math.cos(ang) * startR).toFixed(1)),
        Number((first.y + Math.sin(ang) * startR).toFixed(1)),
      );
    }
  }

  return polygon;
}

/**
 * Generates parallel diagonal hatching segments along a brush path.
 */
export function buildHatchSegments(
  flatPoints: number[],
  brushWidth: number,
  spacing = 12,
  angleDeg = -45,
): Array<[number, number, number, number]> {
  const count = Math.floor(flatPoints.length / 2);
  if (count === 0) return [];

  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * Math.max(14, brushWidth * 1.4);
  const dy = Math.sin(rad) * Math.max(14, brushWidth * 1.4);

  const segments: Array<[number, number, number, number]> = [];
  let lastPlacedX = -Infinity;
  let lastPlacedY = -Infinity;
  const minStep = Math.max(6, spacing);

  for (let i = 0; i < count; i++) {
    const px = flatPoints[i * 2] ?? 0;
    const py = flatPoints[i * 2 + 1] ?? 0;
    if (Math.hypot(px - lastPlacedX, py - lastPlacedY) >= minStep) {
      segments.push([
        Number((px - dx).toFixed(1)),
        Number((py - dy).toFixed(1)),
        Number((px + dx).toFixed(1)),
        Number((py + dy).toFixed(1)),
      ]);
      lastPlacedX = px;
      lastPlacedY = py;
    }
  }
  return segments;
}

/**
 * Generates a sinusoidal wavy polyline [x0, y0, ...] from (x1, y1) to (x2, y2),
 * ending slightly short of (x2, y2) so an arrowhead attaches cleanly.
 */
export function buildWavyLinePoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  amplitude = 8,
  wavelength = 28,
): number[] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return [x1, y1, x2, y2];

  const ux = dx / dist;
  const uy = dy / dist;
  const nx = -uy;
  const ny = ux;

  const usableDist = Math.max(4, dist - 14);
  const steps = Math.max(12, Math.round(usableDist / 5));
  const points: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const along = t * usableDist;
    // Fade wave amplitude near ends so arrowhead enters straight
    const envelope = Math.sin(t * Math.PI);
    const wave = Math.sin((along / wavelength) * Math.PI * 2) * amplitude * Math.min(1, envelope * 1.6);
    points.push(
      Number((x1 + ux * along + nx * wave).toFixed(1)),
      Number((y1 + uy * along + ny * wave).toFixed(1)),
    );
  }
  points.push(x2, y2);
  return points;
}


