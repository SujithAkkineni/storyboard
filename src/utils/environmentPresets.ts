import type { DrawingData, DrawingGuides, DrawingShape } from '../types/drawing';
import { generateId } from './id';

export type EnvironmentPresetId = 'alley' | 'corridor' | 'room' | 'street';

export interface EnvironmentPresetResult {
  shapes: DrawingShape[];
  guides: Partial<DrawingGuides>;
}

const INK = '#111214';
const CHARCOAL = '#363940';
const MID_GRAY = '#7b808b';
const WASH_GRAY = '#c4c7ce';

export function buildEnvironmentPreset(
  presetId: EnvironmentPresetId,
  width: number,
  height: number,
): EnvironmentPresetResult {
  const vx = Math.round(width * 0.5);
  const vy = Math.round(height * 0.48);

  switch (presetId) {
    case 'alley':
      return {
        guides: {
          horizon: true,
          vanishingPoint: true,
          vanishingPointX: vx,
          vanishingPointY: Math.round(height * 0.62),
        },
        shapes: [
          {
            id: generateId(),
            layerId: 'background',
            type: 'shade',
            points: [0, 0, width, 0, width, Math.round(height * 0.62), 0, Math.round(height * 0.62)],
            fill: WASH_GRAY,
            stroke: WASH_GRAY,
            strokeWidth: 0,
            opacity: 0.4,
            isMultiply: true,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [0, Math.round(height * 0.62), width, Math.round(height * 0.62)],
            stroke: MID_GRAY,
            strokeWidth: 2,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [Math.round(width * 0.05), height, Math.round(width * 0.43), Math.round(height * 0.62)],
            stroke: INK,
            strokeWidth: 3,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [Math.round(width * 0.95), height, Math.round(width * 0.57), Math.round(height * 0.62)],
            stroke: INK,
            strokeWidth: 3,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'asset',
            assetId: 'prop-building',
            x: Math.round(width * 0.04),
            y: Math.round(height * 0.06),
            width: Math.round(width * 0.25),
            height: Math.round(height * 0.68),
            stroke: INK,
            strokeWidth: 2,
            opacity: 0.85,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'asset',
            assetId: 'prop-building',
            x: Math.round(width * 0.71),
            y: Math.round(height * 0.08),
            width: Math.round(width * 0.25),
            height: Math.round(height * 0.66),
            stroke: INK,
            strokeWidth: 2,
            opacity: 0.85,
          },
        ],
      };

    case 'corridor':
      return {
        guides: {
          horizon: true,
          vanishingPoint: true,
          vanishingPointX: vx,
          vanishingPointY: vy,
        },
        shapes: [
          {
            id: generateId(),
            layerId: 'background',
            type: 'shade',
            points: [0, 0, Math.round(width * 0.34), Math.round(height * 0.22), Math.round(width * 0.34), Math.round(height * 0.74), 0, height],
            fill: WASH_GRAY,
            stroke: WASH_GRAY,
            strokeWidth: 0,
            opacity: 0.58,
            isMultiply: true,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'shade',
            points: [width, 0, Math.round(width * 0.66), Math.round(height * 0.22), Math.round(width * 0.66), Math.round(height * 0.74), width, height],
            fill: CHARCOAL,
            stroke: CHARCOAL,
            strokeWidth: 0,
            opacity: 0.38,
            isMultiply: true,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [0, 0, Math.round(width * 0.34), Math.round(height * 0.22)],
            stroke: INK,
            strokeWidth: 2.5,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [width, 0, Math.round(width * 0.66), Math.round(height * 0.22)],
            stroke: INK,
            strokeWidth: 2.5,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [0, height, Math.round(width * 0.34), Math.round(height * 0.74)],
            stroke: INK,
            strokeWidth: 2.5,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [width, height, Math.round(width * 0.66), Math.round(height * 0.74)],
            stroke: INK,
            strokeWidth: 2.5,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'rectangle',
            x: Math.round(width * 0.34),
            y: Math.round(height * 0.22),
            width: Math.round(width * 0.32),
            height: Math.round(height * 0.52),
            stroke: INK,
            strokeWidth: 2.5,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'asset',
            assetId: 'prop-door',
            x: Math.round(width * 0.43),
            y: Math.round(height * 0.26),
            width: Math.round(width * 0.14),
            height: Math.round(height * 0.48),
            stroke: INK,
            strokeWidth: 2,
          },
        ],
      };

    case 'room':
      return {
        guides: {
          horizon: true,
          thirds: true,
          vanishingPoint: false,
        },
        shapes: [
          {
            id: generateId(),
            layerId: 'background',
            type: 'shade',
            points: [0, 0, Math.round(width * 0.28), 0, Math.round(width * 0.28), Math.round(height * 0.75), 0, height],
            fill: WASH_GRAY,
            stroke: WASH_GRAY,
            strokeWidth: 0,
            opacity: 0.45,
            isMultiply: true,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [Math.round(width * 0.28), 0, Math.round(width * 0.28), Math.round(height * 0.75)],
            stroke: INK,
            strokeWidth: 2.5,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [Math.round(width * 0.28), Math.round(height * 0.75), width, Math.round(height * 0.75)],
            stroke: INK,
            strokeWidth: 2.5,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [Math.round(width * 0.28), Math.round(height * 0.75), 0, height],
            stroke: INK,
            strokeWidth: 2.5,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'asset',
            assetId: 'prop-window',
            x: Math.round(width * 0.56),
            y: Math.round(height * 0.14),
            width: Math.round(width * 0.22),
            height: Math.round(height * 0.34),
            stroke: INK,
            strokeWidth: 2,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'asset',
            assetId: 'prop-table',
            x: Math.round(width * 0.36),
            y: Math.round(height * 0.56),
            width: Math.round(width * 0.32),
            height: Math.round(height * 0.34),
            stroke: INK,
            strokeWidth: 2,
          },
        ],
      };

    case 'street':
      return {
        guides: {
          horizon: true,
          vanishingPoint: true,
          vanishingPointX: vx,
          vanishingPointY: Math.round(height * 0.52),
        },
        shapes: [
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [0, Math.round(height * 0.52), width, Math.round(height * 0.52)],
            stroke: MID_GRAY,
            strokeWidth: 2,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'shade',
            points: [Math.round(width * 0.14), height, Math.round(width * 0.44), Math.round(height * 0.52), Math.round(width * 0.56), Math.round(height * 0.52), Math.round(width * 0.86), height],
            fill: WASH_GRAY,
            stroke: WASH_GRAY,
            strokeWidth: 0,
            opacity: 0.45,
            isMultiply: true,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [Math.round(width * 0.14), height, Math.round(width * 0.44), Math.round(height * 0.52)],
            stroke: INK,
            strokeWidth: 2.5,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'line',
            points: [Math.round(width * 0.86), height, Math.round(width * 0.56), Math.round(height * 0.52)],
            stroke: INK,
            strokeWidth: 2.5,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'asset',
            assetId: 'prop-building',
            x: Math.round(width * 0.03),
            y: Math.round(height * 0.06),
            width: Math.round(width * 0.24),
            height: Math.round(height * 0.56),
            stroke: INK,
            strokeWidth: 2,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'asset',
            assetId: 'prop-building',
            x: Math.round(width * 0.72),
            y: Math.round(height * 0.08),
            width: Math.round(width * 0.25),
            height: Math.round(height * 0.54),
            stroke: INK,
            strokeWidth: 2,
          },
          {
            id: generateId(),
            layerId: 'background',
            type: 'asset',
            assetId: 'prop-car',
            x: Math.round(width * 0.32),
            y: Math.round(height * 0.58),
            width: Math.round(width * 0.24),
            height: Math.round(height * 0.24),
            stroke: INK,
            strokeWidth: 2,
          },
        ],
      };
  }
}

export function applyEnvironmentPresetToDrawing(
  presetId: EnvironmentPresetId,
  drawing: DrawingData,
): DrawingData {
  const res = buildEnvironmentPreset(presetId, drawing.width, drawing.height);
  return {
    ...drawing,
    shapes: [...res.shapes, ...drawing.shapes],
    guides: {
      ...drawing.guides,
      ...res.guides,
    },
  };
}
