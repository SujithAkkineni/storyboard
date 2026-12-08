import type { AspectRatio, CameraAngle, CameraMovement, ShotType } from '../types';
import { DEFAULT_DRAWING_LAYERS, type DrawingData, type DrawingShape } from '../types/drawing';
import { suggestAnnotationsForMovement } from './cameraAnnotations';
import { generateId } from './id';
import { getVirtualCanvasSize } from './projectHelpers';

const INK = '#111214';
const CHARCOAL = '#363940';
const MID_GRAY = '#7b808b';
const WASH_GRAY = '#c4c7ce';
const PAPER = '#f7f7f4';

function baseComposition(aspectRatio: AspectRatio, shapes: DrawingShape[]): DrawingData {
  const { width, height } = getVirtualCanvasSize(aspectRatio);
  return {
    width,
    height,
    backgroundColor: PAPER,
    layers: DEFAULT_DRAWING_LAYERS.map((l) => ({ ...l })),
    guides: {
      horizon: true,
      center: false,
      safeArea: true,
      thirds: true,
      vanishingPoint: false,
      vanishingPointX: Math.round(width / 2),
      vanishingPointY: Math.round(height / 2),
      grid: false,
    },
    shapes,
  };
}

/**
 * Generates a realistic, pure black-and-white monochrome storyboard sketch
 * tailored to the specified ShotType and optional CameraMovement.
 */
export function generateRealisticComposition(
  shotType: ShotType,
  aspectRatio: AspectRatio,
  movement: CameraMovement = 'Static',
  angle: CameraAngle = 'Eye Level',
): DrawingData {
  const { width: w, height: h } = getVirtualCanvasSize(aspectRatio);
  const shapes: DrawingShape[] = [];

  const addLightingAndDepth = () => {
    // Directional light-to-shadow gradient on background layer for tonal depth
    shapes.unshift({
      id: generateId(),
      layerId: 'background',
      type: 'lightShadow',
      lightX: angle === 'Low' || angle === "Worm's Eye" ? Math.round(w * 0.5) : 0,
      lightY: angle === 'High' || angle === "Bird's Eye" ? 0 : Math.round(h * 0.12),
      targetX: w,
      targetY: h,
      width: w,
      height: h,
      stroke: INK,
      strokeWidth: 0,
      opacity: 0.42,
    });
  };

  const addCam = () => {
    addLightingAndDepth();
    if (angle === 'Dutch') {
      for (const sh of shapes) {
        if (sh.layerId === 'characters') {
          sh.rotation = (sh.rotation ?? 0) - 6;
        }
      }
    }
    const suggested = suggestAnnotationsForMovement(movement, w, h).map((s) => ({
      ...s,
      stroke: INK,
    }));
    shapes.push(...suggested);
  };

  switch (shotType) {
    case 'Extreme Close-Up': {
      const eyeW = Math.round(w * 0.72);
      const eyeH = Math.round(h * 0.72);
      shapes.push(
        {
          id: generateId(),
          layerId: 'background',
          type: 'shade',
          points: [0, 0, w, 0, w, Math.round(h * 0.14), 0, Math.round(h * 0.14)],
          fill: WASH_GRAY,
          stroke: WASH_GRAY,
          strokeWidth: 0,
          opacity: 0.45,
          isMultiply: true,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'shade',
          points: [0, Math.round(h * 0.86), w, Math.round(h * 0.86), w, h, 0, h],
          fill: WASH_GRAY,
          stroke: WASH_GRAY,
          strokeWidth: 0,
          opacity: 0.45,
          isMultiply: true,
        },
        {
          id: generateId(),
          layerId: 'characters',
          type: 'asset',
          assetId: 'human-ecu-eyes',
          x: Math.round((w - eyeW) / 2),
          y: Math.round((h - eyeH) / 2),
          width: eyeW,
          height: eyeH,
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
      );
      addCam();
      return baseComposition(aspectRatio, shapes);
    }

    case 'Close-Up':
    case 'Medium Close-Up': {
      const scale = shotType === 'Close-Up' ? 0.96 : 0.82;
      const size = Math.round(h * scale);
      shapes.push(
        // Dramatic noir side-shadow backdrop
        {
          id: generateId(),
          layerId: 'background',
          type: 'shade',
          points: [0, 0, Math.round(w * 0.48), 0, Math.round(w * 0.36), h, 0, h],
          fill: WASH_GRAY,
          stroke: WASH_GRAY,
          strokeWidth: 0,
          opacity: 0.55,
          isMultiply: true,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'shade',
          points: [Math.round(w * 0.72), 0, w, 0, w, h, Math.round(w * 0.78), h],
          fill: MID_GRAY,
          stroke: MID_GRAY,
          strokeWidth: 0,
          opacity: 0.35,
          isMultiply: true,
        },
        {
          id: generateId(),
          layerId: 'characters',
          type: 'asset',
          assetId: 'human-portrait',
          x: Math.round((w - size) / 2),
          y: Math.round(h - size * 0.94),
          width: size,
          height: size,
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
      );
      addCam();
      return baseComposition(aspectRatio, shapes);
    }

    case 'POV': {
      // First-person POV looking across foreground hands/console toward focal target
      shapes.push(
        {
          id: generateId(),
          layerId: 'background',
          type: 'shade',
          points: [0, 0, w, 0, w, h, 0, h],
          fill: WASH_GRAY,
          stroke: WASH_GRAY,
          strokeWidth: 0,
          opacity: 0.25,
          isMultiply: true,
        },
        // Perspective sightlines converging toward center screen / subject
        {
          id: generateId(),
          layerId: 'background',
          type: 'line',
          points: [0, h, Math.round(w * 0.28), Math.round(h * 0.25)],
          stroke: CHARCOAL,
          strokeWidth: 2.5,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'line',
          points: [w, h, Math.round(w * 0.72), Math.round(h * 0.25)],
          stroke: CHARCOAL,
          strokeWidth: 2.5,
        },
        // Subject / screen / frame inside POV
        {
          id: generateId(),
          layerId: 'background',
          type: 'rectangle',
          x: Math.round(w * 0.24),
          y: Math.round(h * 0.14),
          width: Math.round(w * 0.52),
          height: Math.round(h * 0.58),
          stroke: INK,
          strokeWidth: 4,
          fill: '#ffffff',
        },
        // Grid lines + target reticle inside POV focal frame
        {
          id: generateId(),
          layerId: 'background',
          type: 'line',
          points: [Math.round(w * 0.24), Math.round(h * 0.43), Math.round(w * 0.76), Math.round(h * 0.43)],
          stroke: MID_GRAY,
          strokeWidth: 1.5,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'line',
          points: [Math.round(w * 0.5), Math.round(h * 0.14), Math.round(w * 0.5), Math.round(h * 0.72)],
          stroke: MID_GRAY,
          strokeWidth: 1.5,
        },
        {
          id: generateId(),
          layerId: 'characters',
          type: 'circle',
          x: Math.round(w * 0.55),
          y: Math.round(h * 0.38),
          radius: Math.round(h * 0.08),
          stroke: INK,
          strokeWidth: 3,
        },
        // Foreground POV hand reaching into frame bottom-left
        {
          id: generateId(),
          layerId: 'characters',
          type: 'asset',
          assetId: 'human-hand',
          x: Math.round(w * 0.04),
          y: Math.round(h * 0.5),
          width: Math.round(w * 0.34),
          height: Math.round(h * 0.52),
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
      );
      addCam();
      return baseComposition(aspectRatio, shapes);
    }

    case 'Insert': {
      // Tight macro insert on hand interacting with key prop / doorknob / phone
      const handW = Math.round(w * 0.56);
      const handH = Math.round(h * 0.78);
      shapes.push(
        {
          id: generateId(),
          layerId: 'background',
          type: 'shade',
          points: [0, 0, w, 0, w, h, 0, h],
          fill: WASH_GRAY,
          stroke: WASH_GRAY,
          strokeWidth: 0,
          opacity: 0.3,
          isMultiply: true,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'rectangle',
          x: Math.round(w * 0.56),
          y: Math.round(h * 0.16),
          width: Math.round(w * 0.22),
          height: Math.round(h * 0.68),
          stroke: INK,
          strokeWidth: 3,
          fill: CHARCOAL,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'circle',
          x: Math.round(w * 0.67),
          y: Math.round(h * 0.48),
          radius: Math.round(h * 0.13),
          stroke: INK,
          strokeWidth: 3,
          fill: WASH_GRAY,
        },
        {
          id: generateId(),
          layerId: 'characters',
          type: 'asset',
          assetId: 'human-hand',
          x: Math.round(w * 0.08),
          y: Math.round(h * 0.14),
          width: handW,
          height: handH,
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
      );
      addCam();
      return baseComposition(aspectRatio, shapes);
    }

    case 'Medium Wide': {
      // Corridor / room perspective with full-body walking/standing figure in realistic chiaroscuro
      const figH = Math.round(h * 0.72);
      const figW = Math.round(figH * 0.65);
      shapes.push(
        // Corridor perspective walls & ceiling
        {
          id: generateId(),
          layerId: 'background',
          type: 'shade',
          points: [0, 0, Math.round(w * 0.34), Math.round(h * 0.22), Math.round(w * 0.34), Math.round(h * 0.72), 0, h],
          fill: WASH_GRAY,
          stroke: WASH_GRAY,
          strokeWidth: 0,
          opacity: 0.55,
          isMultiply: true,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'shade',
          points: [w, 0, Math.round(w * 0.66), Math.round(h * 0.22), Math.round(w * 0.66), Math.round(h * 0.72), w, h],
          fill: CHARCOAL,
          stroke: CHARCOAL,
          strokeWidth: 0,
          opacity: 0.35,
          isMultiply: true,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'line',
          points: [0, 0, Math.round(w * 0.34), Math.round(h * 0.22)],
          stroke: INK,
          strokeWidth: 2.5,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'line',
          points: [w, 0, Math.round(w * 0.66), Math.round(h * 0.22)],
          stroke: INK,
          strokeWidth: 2.5,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'line',
          points: [0, h, Math.round(w * 0.34), Math.round(h * 0.72)],
          stroke: INK,
          strokeWidth: 2.5,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'line',
          points: [w, h, Math.round(w * 0.66), Math.round(h * 0.72)],
          stroke: INK,
          strokeWidth: 2.5,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'asset',
          assetId: 'prop-door',
          x: Math.round(w * 0.42),
          y: Math.round(h * 0.24),
          width: Math.round(w * 0.16),
          height: Math.round(h * 0.48),
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
        {
          id: generateId(),
          layerId: 'characters',
          type: 'asset',
          assetId: 'human-walking',
          x: Math.round(w * 0.36),
          y: Math.round(h * 0.24),
          width: figW,
          height: figH,
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
      );
      addCam();
      return baseComposition(aspectRatio, shapes);
    }

    case 'Over-the-Shoulder':
    case 'Two Shot': {
      const figH = Math.round(h * 0.76);
      const figW = Math.round(figH * 0.75);
      shapes.push(
        {
          id: generateId(),
          layerId: 'background',
          type: 'asset',
          assetId: 'prop-table',
          x: Math.round(w * 0.42),
          y: Math.round(h * 0.56),
          width: Math.round(w * 0.46),
          height: Math.round(h * 0.42),
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
        {
          id: generateId(),
          layerId: 'characters',
          type: 'asset',
          assetId: 'human-sitting',
          x: Math.round(w * 0.06),
          y: Math.round(h * 0.28),
          width: figW,
          height: figH,
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
        {
          id: generateId(),
          layerId: 'characters',
          type: 'asset',
          assetId: 'human-portrait',
          x: Math.round(w * 0.56),
          y: Math.round(h * 0.16),
          width: Math.round(h * 0.62),
          height: Math.round(h * 0.62),
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
      );
      addCam();
      return baseComposition(aspectRatio, shapes);
    }

    case 'Extreme Wide':
    case 'Wide': {
      const horizonFactor =
        angle === "Worm's Eye"
          ? 0.84
          : angle === 'Low'
            ? 0.72
            : angle === 'High'
              ? 0.34
              : angle === "Bird's Eye"
                ? 0.2
                : 0.62;
      const horizonY = Math.round(h * horizonFactor);
      const figH = Math.round(h * 0.36);
      const figW = Math.round(figH * 0.55);
      shapes.push(
        {
          id: generateId(),
          layerId: 'background',
          type: 'line',
          points: [0, horizonY, w, horizonY],
          stroke: MID_GRAY,
          strokeWidth: 2.5,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'shade',
          points: [Math.round(w * 0.04), h, Math.round(w * 0.43), horizonY, Math.round(w * 0.57), horizonY, Math.round(w * 0.96), h],
          fill: WASH_GRAY,
          stroke: WASH_GRAY,
          strokeWidth: 0,
          opacity: 0.55,
          isMultiply: true,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'asset',
          assetId: 'prop-building',
          x: Math.round(w * 0.06),
          y: Math.round(h * 0.08),
          width: Math.round(w * 0.24),
          height: Math.round(h * 0.66),
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
        {
          id: generateId(),
          layerId: 'background',
          type: 'asset',
          assetId: 'prop-building',
          x: Math.round(w * 0.7),
          y: Math.round(h * 0.1),
          width: Math.round(w * 0.24),
          height: Math.round(h * 0.64),
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
        {
          id: generateId(),
          layerId: 'characters',
          type: 'asset',
          assetId: 'human-standing',
          x: Math.round((w - figW) / 2),
          y: Math.max(24, horizonY - Math.round(figH * 0.72)),
          width: figW,
          height: figH,
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
      );
      addCam();
      return baseComposition(aspectRatio, shapes);
    }

    case 'Medium':
    default: {
      const figH = Math.round(h * 0.85);
      const figW = Math.round(figH * 0.65);
      shapes.push(
        {
          id: generateId(),
          layerId: 'background',
          type: 'shade',
          points: [0, 0, Math.round(w * 0.38), 0, Math.round(w * 0.32), h, 0, h],
          fill: WASH_GRAY,
          stroke: WASH_GRAY,
          strokeWidth: 0,
          opacity: 0.5,
          isMultiply: true,
        },
        {
          id: generateId(),
          layerId: 'characters',
          type: 'asset',
          assetId: 'human-standing',
          x: Math.round((w - figW) / 2),
          y: Math.round(h * 0.12),
          width: figW,
          height: figH,
          stroke: INK,
          strokeWidth: 2,
          fill: INK,
        },
      );
      addCam();
      return baseComposition(aspectRatio, shapes);
    }
  }
}
