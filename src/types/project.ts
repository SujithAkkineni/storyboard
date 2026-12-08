import type { DrawingData } from './drawing';

export const SHOT_TYPES = [
  'Extreme Wide',
  'Wide',
  'Medium Wide',
  'Medium',
  'Medium Close-Up',
  'Close-Up',
  'Extreme Close-Up',
  'Over-the-Shoulder',
  'Two Shot',
  'POV',
  'Insert',
] as const;

export type ShotType = (typeof SHOT_TYPES)[number];

export const CAMERA_ANGLES = [
  'Eye Level',
  'High',
  'Low',
  'Dutch',
  "Bird's Eye",
  "Worm's Eye",
] as const;

export type CameraAngle = (typeof CAMERA_ANGLES)[number];

export const CAMERA_MOVEMENTS = [
  'Static',
  'Pan',
  'Tilt',
  'Dolly In',
  'Dolly Out',
  'Tracking',
  'Crane',
  'Handheld',
  'Steadicam',
  'Zoom',
] as const;

export type CameraMovement = (typeof CAMERA_MOVEMENTS)[number];

export const ASPECT_RATIOS = ['16:9', '2.39:1', '1.85:1', '4:3', '9:16'] as const;

export type AspectRatio = (typeof ASPECT_RATIOS)[number];

export const INT_EXT_OPTIONS = ['INT', 'EXT', 'INT/EXT'] as const;

export type IntExt = (typeof INT_EXT_OPTIONS)[number];

export const PROJECT_FORMATS = [
  'Feature Film',
  'Short Film',
  'Series Episode',
  'Commercial',
  'Music Video',
  'Animation',
  'Documentary',
] as const;

export type ProjectFormat = (typeof PROJECT_FORMATS)[number] | string;

export type BoardViewMode = 'grid' | 'filmstrip' | 'single';

export interface ProjectSettings {
  defaultLens: string;
  defaultDuration: number;
  gridZoom: number;
  viewMode?: BoardViewMode;
  showGuidesByDefault: boolean;
}

export interface Shot {
  id: string;
  /** Derived from array order (1-based). Never stored as source of truth. */
  number: number;
  imageId?: string;
  sketchFilter?: boolean;
  drawing?: DrawingData;
  shotType: ShotType;
  angle: CameraAngle;
  lens: string;
  movement: CameraMovement;
  duration: number;
  action: string;
  dialogue: string;
  sound: string;
  notes: string;
}

export interface Scene {
  id: string;
  /** Derived from array order (1-based). Never stored as source of truth. */
  number: number;
  heading: string;
  intExt: IntExt;
  location: string;
  timeOfDay: string;
  description: string;
  characters: string[];
  props: string[];
  notes: string;
  collapsed: boolean;
  shots: Shot[];
}

export interface Project {
  id: string;
  title: string;
  director: string;
  writer: string;
  genre: string;
  logline: string;
  format: ProjectFormat;
  aspectRatio: AspectRatio;
  createdAt: string;
  updatedAt: string;
  scenes: Scene[];
  settings: ProjectSettings;
}

export interface StoredImage {
  id: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  createdAt: string;
}

export interface ProjectExportBundle {
  schemaVersion: 1;
  exportedAt: string;
  project: Project;
  images?: Record<string, string>;
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export type WorkspaceView = 'dashboard' | 'storyboard' | 'shotlist';

