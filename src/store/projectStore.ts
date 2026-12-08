import { create } from 'zustand';
import { dexieProjectRepository, type ProjectRepository } from '../db';
import type {
  AspectRatio,
  Project,
  SaveStatus,
  Scene,
  Shot,
  WorkspaceView,
} from '../types';
import type { DrawingData } from '../types/drawing';
import { generateId } from '../utils/id';
import {
  createDefaultProjectSettings,
  createEmptyScene,
  createEmptyShot,
  renumberProject,
  reorderScenesInProject,
  reorderShotsInScene,
} from '../utils/projectHelpers';

const MAX_HISTORY_LENGTH = 50;
const AUTOSAVE_DEBOUNCE_MS = 500;
const COALESCE_WINDOW_MS = 800;

let repository: ProjectRepository = dexieProjectRepository;

export function setProjectRepositoryForTests(repo: ProjectRepository): void {
  repository = repo;
}

export interface CreateProjectInput {
  title: string;
  director: string;
  writer: string;
  genre: string;
  logline: string;
  format: string;
  aspectRatio: AspectRatio;
}

interface UpdateOptions {
  coalesceKey?: string;
  recordHistory?: boolean;
}

interface ProjectStoreState {
  projects: Project[];
  projectsLoaded: boolean;
  project: Project | null;
  view: WorkspaceView;
  selectedSceneId: string | null;
  selectedShotId: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  past: Project[];
  future: Project[];
  lastCoalesceKey: string | null;
  lastCoalesceTime: number;

  // Navigation & lifecycle
  loadProjects: () => Promise<Project[]>;
  openProject: (id: string) => Promise<void>;
  closeProject: () => void;
  setView: (view: WorkspaceView) => void;
  selectScene: (sceneId: string | null) => void;
  selectShot: (shotId: string | null, sceneId?: string) => void;
  navigateShot: (direction: 'prev' | 'next') => void;

  // Dashboard CRUD
  createProject: (input: CreateProjectInput) => Promise<Project>;
  renameProject: (id: string, title: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  updateProjectMetadata: (patch: Partial<CreateProjectInput>) => void;
  updateProjectSettings: (patch: Partial<Project['settings']>) => void;

  // Scene mutations
  addScene: (overrides?: Partial<Omit<Scene, 'id' | 'number'>>) => Scene | null;
  updateScene: (sceneId: string, patch: Partial<Omit<Scene, 'id' | 'number' | 'shots'>>) => void;
  deleteScene: (sceneId: string) => void;
  duplicateScene: (sceneId: string) => Scene | null;
  toggleSceneCollapsed: (sceneId: string) => void;
  reorderScenes: (fromIndex: number, toIndex: number) => void;

  // Shot mutations
  addShot: (sceneId?: string, overrides?: Partial<Omit<Shot, 'id' | 'number'>>) => Shot | null;
  updateShot: (
    sceneId: string,
    shotId: string,
    patch: Partial<Omit<Shot, 'id' | 'number'>>,
    coalesceKey?: string,
  ) => void;
  deleteShot: (sceneId: string, shotId: string) => void;
  duplicateShot: (sceneId: string, shotId: string) => Shot | null;
  reorderShots: (sceneId: string, fromIndex: number, toIndex: number) => void;
  setShotImage: (sceneId: string, shotId: string, imageId: string | undefined) => void;
  setShotDrawing: (sceneId: string, shotId: string, drawing: DrawingData | undefined) => void;

  // History & persistence
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  saveNow: () => Promise<void>;
  resetStoreForTests: () => void;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

function clearSaveTimer(): void {
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
}

function findSelectionAfterChange(
  project: Project,
  preferredSceneId: string | null,
  preferredShotId: string | null,
): { sceneId: string | null; shotId: string | null } {
  const scene =
    project.scenes.find((s) => s.id === preferredSceneId) ?? project.scenes[0] ?? null;
  if (!scene) {
    return { sceneId: null, shotId: null };
  }
  const shot = scene.shots.find((sh) => sh.id === preferredShotId) ?? scene.shots[0] ?? null;
  return {
    sceneId: scene.id,
    shotId: shot ? shot.id : null,
  };
}

export const useProjectStore = create<ProjectStoreState>((set, get) => {
  const scheduleAutosave = () => {
    clearSaveTimer();
    set({ saveStatus: 'saving', saveError: null });
    saveTimer = setTimeout(() => {
      saveTimer = null;
      void get().saveNow();
    }, AUTOSAVE_DEBOUNCE_MS);
  };

  const applyProjectMutation = (
    updater: (current: Project) => Project,
    options: UpdateOptions = {},
  ) => {
    const current = get().project;
    if (!current) return;

    const nowMs = Date.now();
    const recordHistory = options.recordHistory ?? true;
    const { past, lastCoalesceKey, lastCoalesceTime } = get();

    const updated = renumberProject({
      ...updater(current),
      updatedAt: new Date().toISOString(),
    });

    let nextPast = past;
    let nextCoalesceKey = options.coalesceKey ?? null;
    let nextCoalesceTime = nowMs;

    if (recordHistory) {
      const shouldCoalesce =
        options.coalesceKey !== undefined &&
        options.coalesceKey === lastCoalesceKey &&
        nowMs - lastCoalesceTime < COALESCE_WINDOW_MS &&
        past.length > 0;

      if (!shouldCoalesce) {
        nextPast = [...past, current].slice(-MAX_HISTORY_LENGTH);
      }
    } else {
      nextCoalesceKey = null;
      nextCoalesceTime = 0;
    }

    const selection = findSelectionAfterChange(
      updated,
      get().selectedSceneId,
      get().selectedShotId,
    );

    set((state) => ({
      project: updated,
      projects: state.projects.map((p) => (p.id === updated.id ? updated : p)),
      past: nextPast,
      future: recordHistory ? [] : state.future,
      lastCoalesceKey: nextCoalesceKey,
      lastCoalesceTime: nextCoalesceTime,
      selectedSceneId: selection.sceneId,
      selectedShotId: selection.shotId,
    }));

    scheduleAutosave();
  };

  return {
    projects: [],
    projectsLoaded: false,
    project: null,
    view: 'dashboard',
    selectedSceneId: null,
    selectedShotId: null,
    saveStatus: 'idle',
    saveError: null,
    past: [],
    future: [],
    lastCoalesceKey: null,
    lastCoalesceTime: 0,

    async loadProjects() {
      const list = await repository.listProjects();
      set({ projects: list, projectsLoaded: true });
      return list;
    },

    async openProject(id) {
      clearSaveTimer();
      const loaded = await repository.getProject(id);
      if (!loaded) {
        throw new Error('Could not find the selected project in local storage.');
      }
      const firstScene = loaded.scenes[0] ?? null;
      const firstShot = firstScene?.shots[0] ?? null;
      set({
        project: loaded,
        view: 'storyboard',
        selectedSceneId: firstScene?.id ?? null,
        selectedShotId: firstShot?.id ?? null,
        past: [],
        future: [],
        saveStatus: 'saved',
        saveError: null,
        lastCoalesceKey: null,
        lastCoalesceTime: 0,
      });
    },

    closeProject() {
      const pending = get().saveStatus === 'saving';
      if (pending) {
        void get().saveNow();
      }
      clearSaveTimer();
      set({
        project: null,
        view: 'dashboard',
        selectedSceneId: null,
        selectedShotId: null,
        past: [],
        future: [],
        saveStatus: 'idle',
        saveError: null,
      });
    },

    setView(view) {
      set({ view });
    },

    selectScene(sceneId) {
      const project = get().project;
      if (!project) return;
      const scene = project.scenes.find((s) => s.id === sceneId);
      set({
        selectedSceneId: sceneId,
        selectedShotId: scene?.shots[0]?.id ?? null,
      });
    },

    selectShot(shotId, sceneId) {
      const project = get().project;
      if (!project) return;
      let targetSceneId = sceneId ?? get().selectedSceneId;
      if (!targetSceneId && shotId) {
        const owner = project.scenes.find((s) => s.shots.some((sh) => sh.id === shotId));
        targetSceneId = owner?.id ?? null;
      }
      set({
        selectedSceneId: targetSceneId,
        selectedShotId: shotId,
      });
    },

    navigateShot(direction) {
      const { project, selectedSceneId, selectedShotId } = get();
      if (!project || project.scenes.length === 0) return;

      const flatShots: Array<{ sceneId: string; shotId: string }> = [];
      for (const scene of project.scenes) {
        for (const shot of scene.shots) {
          flatShots.push({ sceneId: scene.id, shotId: shot.id });
        }
      }
      if (flatShots.length === 0) return;

      const currentIndex = flatShots.findIndex(
        (item) => item.shotId === selectedShotId && item.sceneId === selectedSceneId,
      );

      if (currentIndex === -1) {
        const first = flatShots[0];
        if (first) set({ selectedSceneId: first.sceneId, selectedShotId: first.shotId });
        return;
      }

      const delta = direction === 'next' ? 1 : -1;
      const nextIndex = Math.max(0, Math.min(flatShots.length - 1, currentIndex + delta));
      const target = flatShots[nextIndex];
      if (target) {
        set({ selectedSceneId: target.sceneId, selectedShotId: target.shotId });
      }
    },

    async createProject(input) {
      const title = input.title.trim();
      if (!title) {
        throw new Error('Project title cannot be empty.');
      }
      const now = new Date().toISOString();
      const settings = createDefaultProjectSettings();
      const initialScene = createEmptyScene(1, {
        heading: 'OPENING SCENE',
        intExt: 'INT',
        location: 'LOCATION',
        timeOfDay: 'DAY',
      });
      const project: Project = renumberProject({
        id: generateId(),
        title,
        director: input.director.trim(),
        writer: input.writer.trim(),
        genre: input.genre.trim(),
        logline: input.logline.trim(),
        format: input.format.trim() || 'Short Film',
        aspectRatio: input.aspectRatio,
        createdAt: now,
        updatedAt: now,
        scenes: [initialScene],
        settings,
      });

      const saved = await repository.saveProject(project);
      set((state) => ({
        projects: [saved, ...state.projects.filter((p) => p.id !== saved.id)],
        project: saved,
        view: 'storyboard',
        selectedSceneId: initialScene.id,
        selectedShotId: null,
        past: [],
        future: [],
        saveStatus: 'saved',
        saveError: null,
      }));
      return saved;
    },

    async renameProject(id, title) {
      const trimmed = title.trim();
      if (!trimmed) {
        throw new Error('Project title cannot be empty.');
      }
      const target =
        get().project?.id === id
          ? get().project
          : (await repository.getProject(id)) ?? null;
      if (!target) {
        throw new Error('Project not found.');
      }
      const saved = await repository.saveProject({
        ...target,
        title: trimmed,
      });
      set((state) => ({
        projects: state.projects.map((p) => (p.id === saved.id ? saved : p)),
        project: state.project?.id === saved.id ? saved : state.project,
      }));
    },

    async duplicateProject(id) {
      const copy = await repository.duplicateProject(id);
      set((state) => ({
        projects: [copy, ...state.projects],
      }));
      return copy;
    },

    async deleteProject(id) {
      await repository.deleteProject(id);
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
        project: state.project?.id === id ? null : state.project,
        view: state.project?.id === id ? 'dashboard' : state.view,
      }));
    },

    updateProjectMetadata(patch) {
      applyProjectMutation(
        (current) => ({
          ...current,
          title: patch.title !== undefined ? patch.title : current.title,
          director: patch.director !== undefined ? patch.director : current.director,
          writer: patch.writer !== undefined ? patch.writer : current.writer,
          genre: patch.genre !== undefined ? patch.genre : current.genre,
          logline: patch.logline !== undefined ? patch.logline : current.logline,
          format: patch.format !== undefined ? patch.format : current.format,
          aspectRatio: patch.aspectRatio !== undefined ? patch.aspectRatio : current.aspectRatio,
        }),
        { coalesceKey: 'project-meta' },
      );
    },

    updateProjectSettings(patch) {
      applyProjectMutation(
        (current) => ({
          ...current,
          settings: {
            ...current.settings,
            ...patch,
          },
        }),
        { recordHistory: false },
      );
    },

    addScene(overrides) {
      const current = get().project;
      if (!current) return null;
      const newScene = createEmptyScene(current.scenes.length + 1, overrides);
      applyProjectMutation((proj) => ({
        ...proj,
        scenes: [...proj.scenes, newScene],
      }));
      set({
        selectedSceneId: newScene.id,
        selectedShotId: newScene.shots[0]?.id ?? null,
      });
      return newScene;
    },

    updateScene(sceneId, patch) {
      applyProjectMutation(
        (proj) => ({
          ...proj,
          scenes: proj.scenes.map((s) => (s.id === sceneId ? { ...s, ...patch } : s)),
        }),
        { coalesceKey: `scene:${sceneId}` },
      );
    },

    deleteScene(sceneId) {
      applyProjectMutation((proj) => ({
        ...proj,
        scenes: proj.scenes.filter((s) => s.id !== sceneId),
      }));
    },

    duplicateScene(sceneId) {
      const current = get().project;
      if (!current) return null;
      const idx = current.scenes.findIndex((s) => s.id === sceneId);
      if (idx === -1) return null;
      const source = current.scenes[idx];
      if (!source) return null;

      const copy: Scene = {
        ...structuredClone(source),
        id: generateId(),
        heading: `${source.heading} (Copy)`,
        collapsed: false,
        shots: source.shots.map((sh) => ({
          ...structuredClone(sh),
          id: generateId(),
        })),
      };

      applyProjectMutation((proj) => {
        const scenes = [...proj.scenes];
        scenes.splice(idx + 1, 0, copy);
        return { ...proj, scenes };
      });
      set({
        selectedSceneId: copy.id,
        selectedShotId: copy.shots[0]?.id ?? null,
      });
      return copy;
    },

    toggleSceneCollapsed(sceneId) {
      applyProjectMutation(
        (proj) => ({
          ...proj,
          scenes: proj.scenes.map((s) =>
            s.id === sceneId ? { ...s, collapsed: !s.collapsed } : s,
          ),
        }),
        { recordHistory: false },
      );
    },

    reorderScenes(fromIndex, toIndex) {
      applyProjectMutation((proj) => reorderScenesInProject(proj, fromIndex, toIndex));
    },

    addShot(sceneId, overrides) {
      const current = get().project;
      if (!current) return null;

      const targetSceneId =
        sceneId ?? get().selectedSceneId ?? current.scenes[0]?.id ?? null;

      if (!targetSceneId) {
        const autoScene = createEmptyScene(1, { heading: 'SCENE 1' });
        const firstShot = createEmptyShot(1, current.settings, overrides);
        autoScene.shots.push(firstShot);
        applyProjectMutation((proj) => ({
          ...proj,
          scenes: [autoScene],
        }));
        set({ selectedSceneId: autoScene.id, selectedShotId: firstShot.id });
        return firstShot;
      }

      const scene = current.scenes.find((s) => s.id === targetSceneId);
      if (!scene) return null;

      const newShot = createEmptyShot(scene.shots.length + 1, current.settings, overrides);
      applyProjectMutation((proj) => ({
        ...proj,
        scenes: proj.scenes.map((s) =>
          s.id === targetSceneId
            ? { ...s, collapsed: false, shots: [...s.shots, newShot] }
            : s,
        ),
      }));
      set({
        selectedSceneId: targetSceneId,
        selectedShotId: newShot.id,
      });
      return newShot;
    },

    updateShot(sceneId, shotId, patch, coalesceKey) {
      applyProjectMutation(
        (proj) => ({
          ...proj,
          scenes: proj.scenes.map((scene) =>
            scene.id === sceneId
              ? {
                  ...scene,
                  shots: scene.shots.map((shot) =>
                    shot.id === shotId ? { ...shot, ...patch } : shot,
                  ),
                }
              : scene,
          ),
        }),
        { coalesceKey: coalesceKey ?? `shot:${shotId}` },
      );
    },

    deleteShot(sceneId, shotId) {
      const current = get().project;
      if (!current) return;
      const scene = current.scenes.find((s) => s.id === sceneId);
      const shotIndex = scene?.shots.findIndex((sh) => sh.id === shotId) ?? -1;

      applyProjectMutation((proj) => ({
        ...proj,
        scenes: proj.scenes.map((s) =>
          s.id === sceneId
            ? { ...s, shots: s.shots.filter((sh) => sh.id !== shotId) }
            : s,
        ),
      }));

      const updatedScene = get().project?.scenes.find((s) => s.id === sceneId);
      if (updatedScene && updatedScene.shots.length > 0) {
        const nextIdx = Math.min(Math.max(0, shotIndex), updatedScene.shots.length - 1);
        set({ selectedShotId: updatedScene.shots[nextIdx]?.id ?? null });
      } else {
        set({ selectedShotId: null });
      }
    },

    duplicateShot(sceneId, shotId) {
      const current = get().project;
      if (!current) return null;
      const scene = current.scenes.find((s) => s.id === sceneId);
      if (!scene) return null;
      const idx = scene.shots.findIndex((sh) => sh.id === shotId);
      if (idx === -1) return null;
      const source = scene.shots[idx];
      if (!source) return null;

      const copy: Shot = {
        ...structuredClone(source),
        id: generateId(),
      };

      applyProjectMutation((proj) => ({
        ...proj,
        scenes: proj.scenes.map((s) => {
          if (s.id !== sceneId) return s;
          const nextShots = [...s.shots];
          nextShots.splice(idx + 1, 0, copy);
          return { ...s, shots: nextShots };
        }),
      }));

      set({ selectedSceneId: sceneId, selectedShotId: copy.id });
      return copy;
    },

    reorderShots(sceneId, fromIndex, toIndex) {
      applyProjectMutation((proj) => reorderShotsInScene(proj, sceneId, fromIndex, toIndex));
    },

    setShotImage(sceneId, shotId, imageId) {
      applyProjectMutation((proj) => ({
        ...proj,
        scenes: proj.scenes.map((s) =>
          s.id === sceneId
            ? {
                ...s,
                shots: s.shots.map((sh) =>
                  sh.id === shotId ? { ...sh, imageId } : sh,
                ),
              }
            : s,
        ),
      }));
    },

    setShotDrawing(sceneId, shotId, drawing) {
      applyProjectMutation((proj) => ({
        ...proj,
        scenes: proj.scenes.map((s) =>
          s.id === sceneId
            ? {
                ...s,
                shots: s.shots.map((sh) =>
                  sh.id === shotId ? { ...sh, drawing } : sh,
                ),
              }
            : s,
        ),
      }));
    },

    undo() {
      const { past, project, future } = get();
      if (!project || past.length === 0) return;

      const previous = past[past.length - 1];
      if (!previous) return;

      const nextPast = past.slice(0, -1);
      const nextFuture = [project, ...future].slice(0, MAX_HISTORY_LENGTH);
      const selection = findSelectionAfterChange(
        previous,
        get().selectedSceneId,
        get().selectedShotId,
      );

      set((state) => ({
        project: previous,
        projects: state.projects.map((p) => (p.id === previous.id ? previous : p)),
        past: nextPast,
        future: nextFuture,
        lastCoalesceKey: null,
        selectedSceneId: selection.sceneId,
        selectedShotId: selection.shotId,
      }));
      scheduleAutosave();
    },

    redo() {
      const { past, project, future } = get();
      if (!project || future.length === 0) return;

      const next = future[0];
      if (!next) return;

      const nextFuture = future.slice(1);
      const nextPast = [...past, project].slice(-MAX_HISTORY_LENGTH);
      const selection = findSelectionAfterChange(
        next,
        get().selectedSceneId,
        get().selectedShotId,
      );

      set((state) => ({
        project: next,
        projects: state.projects.map((p) => (p.id === next.id ? next : p)),
        past: nextPast,
        future: nextFuture,
        lastCoalesceKey: null,
        selectedSceneId: selection.sceneId,
        selectedShotId: selection.shotId,
      }));
      scheduleAutosave();
    },

    canUndo() {
      return get().past.length > 0;
    },

    canRedo() {
      return get().future.length > 0;
    },

    async saveNow() {
      clearSaveTimer();
      const project = get().project;
      if (!project) return;

      set({ saveStatus: 'saving', saveError: null });
      try {
        const saved = await repository.saveProject(project);
        set((state) => ({
          saveStatus: 'saved',
          saveError: null,
          projects: state.projects.map((p) => (p.id === saved.id ? saved : p)),
        }));
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to save project to browser storage.';
        set({ saveStatus: 'error', saveError: message });
      }
    },

    resetStoreForTests() {
      clearSaveTimer();
      set({
        projects: [],
        projectsLoaded: false,
        project: null,
        view: 'dashboard',
        selectedSceneId: null,
        selectedShotId: null,
        saveStatus: 'idle',
        saveError: null,
        past: [],
        future: [],
        lastCoalesceKey: null,
        lastCoalesceTime: 0,
      });
    },
  };
});

