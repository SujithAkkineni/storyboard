import type {
  AspectRatio,
  Project,
  ProjectSettings,
  Scene,
  Shot,
} from '../types';
import {
  DEFAULT_DRAWING_LAYERS,
  type DrawingData,
} from '../types/drawing';
import { generateId } from './id';

export function createDefaultProjectSettings(): ProjectSettings {
  return {
    defaultLens: '35mm',
    defaultDuration: 3,
    gridZoom: 1,
    viewMode: 'grid',
    showGuidesByDefault: true,
  };
}

export function getAspectRatioNumber(aspectRatio: AspectRatio): number {
  switch (aspectRatio) {
    case '16:9':
      return 16 / 9;
    case '2.39:1':
      return 2.39;
    case '1.85:1':
      return 1.85;
    case '4:3':
      return 4 / 3;
    case '9:16':
      return 9 / 16;
  }
}

export function getVirtualCanvasSize(aspectRatio: AspectRatio): {
  width: number;
  height: number;
} {
  const ratio = getAspectRatioNumber(aspectRatio);
  if (ratio >= 1) {
    const width = 1200;
    return { width, height: Math.round(width / ratio) };
  }
  const height = 1200;
  return { width: Math.round(height * ratio), height };
}

export function createEmptyDrawing(aspectRatio: AspectRatio): DrawingData {
  const { width, height } = getVirtualCanvasSize(aspectRatio);
  return {
    width,
    height,
    backgroundColor: '#f7f5f0',
    layers: DEFAULT_DRAWING_LAYERS.map((l) => ({ ...l })),
    shapes: [],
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
  };
}

/**
 * Re-derives scene.number and shot.number strictly from array order (1-based).
 * Array index is always the single source of truth.
 */
export function renumberProject(project: Project): Project {
  const scenes: Scene[] = project.scenes.map((scene, sceneIndex) => ({
    ...scene,
    number: sceneIndex + 1,
    shots: scene.shots.map((shot, shotIndex) => ({
      ...shot,
      number: shotIndex + 1,
    })),
  }));
  return {
    ...project,
    scenes,
  };
}

export function reorderArray<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) {
    return [...items];
  }
  next.splice(toIndex, 0, moved);
  return next;
}

export function reorderScenesInProject(
  project: Project,
  fromIndex: number,
  toIndex: number,
): Project {
  const scenes = reorderArray(project.scenes, fromIndex, toIndex);
  return renumberProject({
    ...project,
    scenes,
  });
}

export function reorderShotsInScene(
  project: Project,
  sceneId: string,
  fromIndex: number,
  toIndex: number,
): Project {
  const scenes = project.scenes.map((scene) => {
    if (scene.id !== sceneId) return scene;
    return {
      ...scene,
      shots: reorderArray(scene.shots, fromIndex, toIndex),
    };
  });
  return renumberProject({
    ...project,
    scenes,
  });
}

export function createEmptyScene(
  number = 1,
  overrides: Partial<Omit<Scene, 'id' | 'number'>> = {},
): Scene {
  return {
    id: generateId(),
    number,
    heading: overrides.heading ?? `SCENE ${number}`,
    intExt: overrides.intExt ?? 'INT',
    location: overrides.location ?? 'UNTITLED LOCATION',
    timeOfDay: overrides.timeOfDay ?? 'DAY',
    description: overrides.description ?? '',
    characters: overrides.characters ?? [],
    props: overrides.props ?? [],
    notes: overrides.notes ?? '',
    collapsed: overrides.collapsed ?? false,
    shots: overrides.shots ?? [],
  };
}

export function createEmptyShot(
  number = 1,
  settings?: ProjectSettings,
  overrides: Partial<Omit<Shot, 'id' | 'number'>> = {},
): Shot {
  return {
    id: generateId(),
    number,
    imageId: overrides.imageId,
    sketchFilter: overrides.sketchFilter,
    drawing: overrides.drawing,
    shotType: overrides.shotType ?? 'Medium',
    angle: overrides.angle ?? 'Eye Level',
    lens: overrides.lens ?? settings?.defaultLens ?? '35mm',
    movement: overrides.movement ?? 'Static',
    duration: overrides.duration ?? settings?.defaultDuration ?? 3,
    action: overrides.action ?? '',
    dialogue: overrides.dialogue ?? '',
    sound: overrides.sound ?? '',
    notes: overrides.notes ?? '',
  };
}

export function getTotalShotsCount(project: Project): number {
  return project.scenes.reduce((sum, scene) => sum + scene.shots.length, 0);
}

export function getTotalDurationSeconds(project: Project): number {
  return project.scenes.reduce(
    (sum, scene) =>
      sum + scene.shots.reduce((shotSum, shot) => shotSum + (Number(shot.duration) || 0), 0),
    0,
  );
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export function formatSceneSlugline(scene: Scene): string {
  const loc = scene.location.trim() || 'LOCATION';
  const tod = scene.timeOfDay.trim() || 'DAY';
  return `${scene.intExt}. ${loc} - ${tod}`;
}

export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

