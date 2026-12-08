import {
  ASPECT_RATIOS,
  CAMERA_ANGLES,
  CAMERA_MOVEMENTS,
  INT_EXT_OPTIONS,
  SHOT_TYPES,
  type AspectRatio,
  type CameraAngle,
  type CameraMovement,
  type IntExt,
  type Project,
  type ProjectExportBundle,
  type Scene,
  type Shot,
  type ShotType,
} from '../types';
import {
  DEFAULT_DRAWING_LAYERS,
  type DrawingData,
  type DrawingLayer,
  type DrawingShape,
} from '../types/drawing';
import { createDefaultProjectSettings, renumberProject } from './projectHelpers';

export type ValidationResult =
  | {
      ok: true;
      bundle: ProjectExportBundle;
    }
  | {
      ok: false;
      errors: string[];
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isOneOf<T extends readonly string[]>(value: unknown, allowed: T): value is T[number] {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function validateDrawing(raw: unknown, prefix: string, errors: string[]): DrawingData | undefined {
  if (raw === undefined) return undefined;
  if (!isRecord(raw)) {
    errors.push(`${prefix}: drawing must be an object.`);
    return undefined;
  }
  if (!isFiniteNumber(raw.width) || raw.width <= 0 || !isFiniteNumber(raw.height) || raw.height <= 0) {
    errors.push(`${prefix}: drawing must have positive width and height.`);
    return undefined;
  }
  if (!Array.isArray(raw.shapes)) {
    errors.push(`${prefix}: drawing.shapes must be an array.`);
    return undefined;
  }

  const validShapes: DrawingShape[] = [];
  raw.shapes.forEach((shape, idx) => {
    if (!isRecord(shape) || !isString(shape.type) || !isString(shape.id)) {
      errors.push(`${prefix}: drawing.shapes[${idx}] is missing required id or type.`);
      return;
    }
    validShapes.push(shape as unknown as DrawingShape);
  });

  const rawGuides = isRecord(raw.guides) ? raw.guides : {};
  const layers: DrawingLayer[] | undefined = Array.isArray(raw.layers)
    ? raw.layers
        .filter(isRecord)
        .filter((l) => isString(l.id) && isString(l.name))
        .map((l) => ({
          id: l.id as DrawingLayer['id'],
          name: l.name as string,
          visible: typeof l.visible === 'boolean' ? l.visible : true,
        }))
    : DEFAULT_DRAWING_LAYERS.map((l) => ({ ...l }));

  return {
    width: raw.width,
    height: raw.height,
    backgroundColor: isString(raw.backgroundColor) ? raw.backgroundColor : '#f7f5f0',
    layers,
    shapes: validShapes,
    guides: {
      horizon: Boolean(rawGuides.horizon),
      center: Boolean(rawGuides.center),
      safeArea: Boolean(rawGuides.safeArea),
      thirds: typeof rawGuides.thirds === 'boolean' ? rawGuides.thirds : true,
      vanishingPoint: Boolean(rawGuides.vanishingPoint),
      vanishingPointX: isFiniteNumber(rawGuides.vanishingPointX)
        ? rawGuides.vanishingPointX
        : Math.round(raw.width / 2),
      vanishingPointY: isFiniteNumber(rawGuides.vanishingPointY)
        ? rawGuides.vanishingPointY
        : Math.round(raw.height / 2),
      grid: Boolean(rawGuides.grid),
    },
  };
}

function validateShot(raw: unknown, sceneNum: number, shotNum: number, errors: string[]): Shot | null {
  const prefix = `Scene ${sceneNum}, Shot ${shotNum}`;
  if (!isRecord(raw)) {
    errors.push(`${prefix}: must be an object.`);
    return null;
  }
  if (!isString(raw.id) || raw.id.trim() === '') {
    errors.push(`${prefix}: id must be a non-empty string.`);
  }
  if (!isOneOf(raw.shotType, SHOT_TYPES)) {
    errors.push(`${prefix}: invalid shotType "${String(raw.shotType)}".`);
  }
  if (!isOneOf(raw.angle, CAMERA_ANGLES)) {
    errors.push(`${prefix}: invalid angle "${String(raw.angle)}".`);
  }
  if (!isOneOf(raw.movement, CAMERA_MOVEMENTS)) {
    errors.push(`${prefix}: invalid movement "${String(raw.movement)}".`);
  }
  if (!isFiniteNumber(raw.duration) || raw.duration < 0) {
    errors.push(`${prefix}: duration must be a non-negative number.`);
  }

  const drawing = validateDrawing(raw.drawing, prefix, errors);

  return {
    id: isString(raw.id) ? raw.id : '',
    number: shotNum,
    imageId: isString(raw.imageId) && raw.imageId.trim() !== '' ? raw.imageId : undefined,
    sketchFilter: typeof raw.sketchFilter === 'boolean' ? raw.sketchFilter : undefined,
    drawing,
    shotType: (isOneOf(raw.shotType, SHOT_TYPES) ? raw.shotType : 'Medium') as ShotType,
    angle: (isOneOf(raw.angle, CAMERA_ANGLES) ? raw.angle : 'Eye Level') as CameraAngle,
    lens: isString(raw.lens) ? raw.lens : '35mm',
    movement: (isOneOf(raw.movement, CAMERA_MOVEMENTS) ? raw.movement : 'Static') as CameraMovement,
    duration: isFiniteNumber(raw.duration) ? raw.duration : 3,
    action: isString(raw.action) ? raw.action : '',
    dialogue: isString(raw.dialogue) ? raw.dialogue : '',
    sound: isString(raw.sound) ? raw.sound : '',
    notes: isString(raw.notes) ? raw.notes : '',
  };
}

function validateScene(raw: unknown, sceneNum: number, errors: string[]): Scene | null {
  const prefix = `Scene ${sceneNum}`;
  if (!isRecord(raw)) {
    errors.push(`${prefix}: must be an object.`);
    return null;
  }
  if (!isString(raw.id) || raw.id.trim() === '') {
    errors.push(`${prefix}: id must be a non-empty string.`);
  }
  if (!isString(raw.heading)) {
    errors.push(`${prefix}: heading must be a string.`);
  }
  if (!isOneOf(raw.intExt, INT_EXT_OPTIONS)) {
    errors.push(`${prefix}: invalid intExt "${String(raw.intExt)}". Expected INT, EXT, or INT/EXT.`);
  }
  if (!Array.isArray(raw.shots)) {
    errors.push(`${prefix}: shots must be an array.`);
  }

  const shots: Shot[] = [];
  if (Array.isArray(raw.shots)) {
    raw.shots.forEach((rawShot, idx) => {
      const validated = validateShot(rawShot, sceneNum, idx + 1, errors);
      if (validated) shots.push(validated);
    });
  }

  return {
    id: isString(raw.id) ? raw.id : '',
    number: sceneNum,
    heading: isString(raw.heading) ? raw.heading : `SCENE ${sceneNum}`,
    intExt: (isOneOf(raw.intExt, INT_EXT_OPTIONS) ? raw.intExt : 'INT') as IntExt,
    location: isString(raw.location) ? raw.location : '',
    timeOfDay: isString(raw.timeOfDay) ? raw.timeOfDay : 'DAY',
    description: isString(raw.description) ? raw.description : '',
    characters: Array.isArray(raw.characters) ? raw.characters.filter(isString) : [],
    props: Array.isArray(raw.props) ? raw.props.filter(isString) : [],
    notes: isString(raw.notes) ? raw.notes : '',
    collapsed: Boolean(raw.collapsed),
    shots,
  };
}

export function validateProjectImport(raw: unknown): ValidationResult {
  if (!isRecord(raw)) {
    return {
      ok: false,
      errors: ['Import file must contain a JSON object.'],
    };
  }

  const errors: string[] = [];
  let rawProject: unknown = raw;
  let images: Record<string, string> | undefined;

  if ('project' in raw) {
    if (raw.schemaVersion !== undefined && raw.schemaVersion !== 1) {
      errors.push(`Unsupported schemaVersion "${String(raw.schemaVersion)}". Expected 1.`);
    }
    rawProject = raw.project;
    if (raw.images !== undefined) {
      if (!isRecord(raw.images)) {
        errors.push('Field "images" must be an object mapping imageId to data URL.');
      } else {
        images = {};
        for (const [key, val] of Object.entries(raw.images)) {
          if (isString(val) && val.startsWith('data:image/')) {
            images[key] = val;
          } else {
            errors.push(`Embedded image "${key}" must be a valid image data URL.`);
          }
        }
      }
    }
  }

  if (!isRecord(rawProject)) {
    return {
      ok: false,
      errors: [...errors, 'Missing or invalid "project" object.'],
    };
  }

  if (!isString(rawProject.id) || rawProject.id.trim() === '') {
    errors.push('Project id is required and must be a non-empty string.');
  }
  if (!isString(rawProject.title) || rawProject.title.trim() === '') {
    errors.push('Project title is required and must be a non-empty string.');
  }
  if (!isOneOf(rawProject.aspectRatio, ASPECT_RATIOS)) {
    errors.push(
      `Invalid aspectRatio "${String(rawProject.aspectRatio)}". Expected one of: ${ASPECT_RATIOS.join(', ')}.`,
    );
  }
  if (!Array.isArray(rawProject.scenes)) {
    errors.push('Project scenes must be an array.');
  }

  const scenes: Scene[] = [];
  if (Array.isArray(rawProject.scenes)) {
    rawProject.scenes.forEach((rawScene, idx) => {
      const validated = validateScene(rawScene, idx + 1, errors);
      if (validated) scenes.push(validated);
    });
  }

  if (errors.length > 0) {
    return { ok: false, errors: errors.slice(0, 12) };
  }

  const defaults = createDefaultProjectSettings();
  const rawSettings = isRecord(rawProject.settings) ? rawProject.settings : {};

  const now = new Date().toISOString();
  const project: Project = renumberProject({
    id: rawProject.id as string,
    title: (rawProject.title as string).trim(),
    director: isString(rawProject.director) ? rawProject.director : '',
    writer: isString(rawProject.writer) ? rawProject.writer : '',
    genre: isString(rawProject.genre) ? rawProject.genre : '',
    logline: isString(rawProject.logline) ? rawProject.logline : '',
    format: isString(rawProject.format) && rawProject.format.trim() ? rawProject.format : 'Short Film',
    aspectRatio: rawProject.aspectRatio as AspectRatio,
    createdAt: isString(rawProject.createdAt) ? rawProject.createdAt : now,
    updatedAt: isString(rawProject.updatedAt) ? rawProject.updatedAt : now,
    scenes,
    settings: {
      defaultLens: isString(rawSettings.defaultLens) ? rawSettings.defaultLens : defaults.defaultLens,
      defaultDuration: isFiniteNumber(rawSettings.defaultDuration)
        ? rawSettings.defaultDuration
        : defaults.defaultDuration,
      gridZoom: isFiniteNumber(rawSettings.gridZoom) ? rawSettings.gridZoom : defaults.gridZoom,
      showGuidesByDefault:
        typeof rawSettings.showGuidesByDefault === 'boolean'
          ? rawSettings.showGuidesByDefault
          : defaults.showGuidesByDefault,
    },
  });

  return {
    ok: true,
    bundle: {
      schemaVersion: 1,
      exportedAt: isString(raw.exportedAt) ? raw.exportedAt : now,
      project,
      images,
    },
  };
}

