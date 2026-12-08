export type DrawingLayerId = 'background' | 'characters' | 'annotations';

export interface DrawingLayer {
  id: DrawingLayerId;
  name: string;
  visible: boolean;
}

export type DrawingTool =
  | 'select'
  | 'pan'
  | 'brush'
  | 'marker'
  | 'hatch'
  | 'gradientBrush'
  | 'lightShadow'
  | 'fill'
  | 'line'
  | 'rectangle'
  | 'circle'
  | 'arrow'
  | 'text'
  | 'eraser'
  | 'cameraArrow'
  | 'cameraBox';

export type CameraArrowPreset =
  | 'Pan Left'
  | 'Pan Right'
  | 'Tilt Up'
  | 'Tilt Down'
  | 'Dolly In'
  | 'Dolly Out'
  | 'Tracking'
  | 'Handheld'
  | 'Crane Up'
  | 'Zoom In';

export interface DrawingGuides {
  horizon: boolean;
  center: boolean;
  safeArea: boolean;
  thirds: boolean;
  vanishingPoint: boolean;
  vanishingPointX?: number;
  vanishingPointY?: number;
  grid: boolean;
}

export interface BaseShape {
  id: string;
  layerId?: DrawingLayerId;
  stroke: string;
  strokeWidth: number;
  opacity?: number;
  x?: number;
  y?: number;
  scaleX?: number;
  scaleY?: number;
  rotation?: number;
}

export interface PencilShape extends BaseShape {
  type: 'pencil';
  points: number[];
  pressures?: number[];
  isEraser?: boolean;
  isMarker?: boolean;
  isGradientWash?: boolean;
  smoothed?: boolean;
}

export interface HatchShape extends BaseShape {
  type: 'hatch';
  points: number[];
  spacing?: number;
  hatchAngleDeg?: number;
}

export interface LightShadowShape extends BaseShape {
  type: 'lightShadow';
  lightX: number;
  lightY: number;
  targetX: number;
  targetY: number;
  width: number;
  height: number;
}

export interface ShadeShape extends BaseShape {
  type: 'shade';
  points: number[];
  fill: string;
  isMultiply?: boolean;
}

export interface LineShape extends BaseShape {
  type: 'line';
  points: [number, number, number, number];
}

export interface ArrowShape extends BaseShape {
  type: 'arrow';
  points: [number, number, number, number];
}

export interface RectShape extends BaseShape {
  type: 'rectangle';
  x: number;
  y: number;
  width: number;
  height: number;
  fill?: string;
}

export interface CircleShape extends BaseShape {
  type: 'circle';
  x: number;
  y: number;
  radius: number;
  fill?: string;
}

export interface TextShape extends BaseShape {
  type: 'text';
  x: number;
  y: number;
  text: string;
  fontSize: number;
}

export interface SvgAssetShape extends BaseShape {
  type: 'asset';
  assetId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fill?: string;
}

export interface CameraArrowShape extends BaseShape {
  type: 'cameraArrow';
  points: [number, number, number, number];
  preset: CameraArrowPreset;
  label?: string;
  doubleLine?: boolean;
  wavy?: boolean;
}

export interface CameraMoveBoxShape extends BaseShape {
  type: 'cameraBox';
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
  endX: number;
  endY: number;
  endWidth: number;
  endHeight: number;
  label?: string;
}

export type DrawingShape =
  | PencilShape
  | HatchShape
  | LightShadowShape
  | ShadeShape
  | LineShape
  | ArrowShape
  | RectShape
  | CircleShape
  | TextShape
  | SvgAssetShape
  | CameraArrowShape
  | CameraMoveBoxShape;

export interface DrawingData {
  width: number;
  height: number;
  backgroundColor: string;
  layers?: DrawingLayer[];
  shapes: DrawingShape[];
  guides: DrawingGuides;
}

export const DEFAULT_DRAWING_LAYERS: DrawingLayer[] = [
  { id: 'background', name: 'Background', visible: true },
  { id: 'characters', name: 'Characters', visible: true },
  { id: 'annotations', name: 'Annotations', visible: true },
];
