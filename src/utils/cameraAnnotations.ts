import type { CameraMovement } from '../types';
import type {
  CameraArrowPreset,
  CameraArrowShape,
  CameraMoveBoxShape,
  DrawingShape,
} from '../types/drawing';
import { generateId } from './id';

export function createCameraArrowForPreset(
  preset: CameraArrowPreset,
  width: number,
  height: number,
  stroke = '#c83e2b',
): CameraArrowShape {
  const cx = Math.round(width / 2);
  const cy = Math.round(height / 2);
  const padX = Math.round(width * 0.14);
  const padY = Math.round(height * 0.16);

  let points: [number, number, number, number] = [padX, cy, width - padX, cy];
  let label: string = preset.toUpperCase();

  switch (preset) {
    case 'Pan Left':
      points = [width - padX, cy, padX, cy];
      label = 'PAN L';
      break;
    case 'Pan Right':
      points = [padX, cy, width - padX, cy];
      label = 'PAN R';
      break;
    case 'Tilt Up':
      points = [cx, height - padY, cx, padY];
      label = 'TILT UP';
      break;
    case 'Tilt Down':
      points = [cx, padY, cx, height - padY];
      label = 'TILT DN';
      break;
    case 'Dolly In':
      points = [cx, height - padY * 0.8, cx, cy];
      label = 'DOLLY IN';
      break;
    case 'Dolly Out':
      points = [cx, cy, cx, height - padY * 0.8];
      label = 'DOLLY OUT';
      break;
    case 'Tracking':
      points = [padX, height - padY, width - padX, height - padY];
      label = 'TRACK';
      break;
    case 'Handheld':
      points = [padX, height - padY, width - padX, height - padY];
      label = 'HANDHELD';
      break;
    case 'Crane Up':
      points = [padX * 1.4, height - padY, width - padX * 1.4, padY];
      label = 'CRANE UP';
      break;
    case 'Zoom In':
      points = [padX * 1.2, padY * 1.2, cx - 24, cy - 14];
      label = 'ZOOM IN';
      break;
  }

  return {
    id: generateId(),
    type: 'cameraArrow',
    layerId: 'annotations',
    points,
    preset,
    label,
    doubleLine: true,
    wavy: preset === 'Handheld',
    stroke,
    strokeWidth: 5,
    opacity: 0.92,
  };
}

export function createCameraMoveBox(
  width: number,
  height: number,
  direction: 'in' | 'out' | 'pan' = 'in',
  stroke = '#c83e2b',
): CameraMoveBoxShape {
  if (direction === 'out') {
    return {
      id: generateId(),
      type: 'cameraBox',
      layerId: 'annotations',
      startX: Math.round(width * 0.3),
      startY: Math.round(height * 0.28),
      startWidth: Math.round(width * 0.4),
      startHeight: Math.round(height * 0.44),
      endX: Math.round(width * 0.08),
      endY: Math.round(height * 0.08),
      endWidth: Math.round(width * 0.84),
      endHeight: Math.round(height * 0.84),
      label: 'PULL OUT',
      stroke,
      strokeWidth: 4,
      opacity: 0.92,
    };
  }
  if (direction === 'pan') {
    return {
      id: generateId(),
      type: 'cameraBox',
      layerId: 'annotations',
      startX: Math.round(width * 0.08),
      startY: Math.round(height * 0.14),
      startWidth: Math.round(width * 0.44),
      startHeight: Math.round(height * 0.72),
      endX: Math.round(width * 0.48),
      endY: Math.round(height * 0.14),
      endWidth: Math.round(width * 0.44),
      endHeight: Math.round(height * 0.72),
      label: 'PAN MOVE',
      stroke,
      strokeWidth: 4,
      opacity: 0.92,
    };
  }
  return {
    id: generateId(),
    type: 'cameraBox',
    layerId: 'annotations',
    startX: Math.round(width * 0.08),
    startY: Math.round(height * 0.08),
    startWidth: Math.round(width * 0.84),
    startHeight: Math.round(height * 0.84),
    endX: Math.round(width * 0.3),
    endY: Math.round(height * 0.28),
    endWidth: Math.round(width * 0.4),
    endHeight: Math.round(height * 0.44),
    label: 'PUSH IN',
    stroke,
    strokeWidth: 4,
    opacity: 0.92,
  };
}

export function suggestAnnotationsForMovement(
  movement: CameraMovement,
  width: number,
  height: number,
): DrawingShape[] {
  switch (movement) {
    case 'Pan':
      return [createCameraArrowForPreset('Pan Right', width, height)];
    case 'Tilt':
      return [createCameraArrowForPreset('Tilt Up', width, height)];
    case 'Dolly In':
      return [createCameraMoveBox(width, height, 'in')];
    case 'Dolly Out':
      return [createCameraMoveBox(width, height, 'out')];
    case 'Zoom':
      return [createCameraMoveBox(width, height, 'in', '#2563eb')];
    case 'Tracking':
      return [createCameraArrowForPreset('Tracking', width, height)];
    case 'Crane':
      return [createCameraArrowForPreset('Crane Up', width, height)];
    case 'Handheld':
      return [createCameraArrowForPreset('Handheld', width, height)];
    case 'Steadicam':
      return [createCameraArrowForPreset('Tracking', width, height, '#374151')];
    case 'Static':
    default:
      return [];
  }
}

