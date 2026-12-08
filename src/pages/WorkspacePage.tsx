import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  FileDown,
  Film,
  Keyboard,
  LayoutGrid,
  List,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Plus,
  Redo2,
  Settings2,
  Square,
  Undo2,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { dexieProjectRepository } from '../db';
import { ExportPdfModal } from '../features/export/ExportPdfModal';
import { ShotListView } from '../features/export/ShotListView';
import { ProjectFormModal } from '../features/projects/ProjectFormModal';
import { SceneEditorModal } from '../features/scenes/SceneEditorModal';
import { SceneSidebar } from '../features/scenes/SceneSidebar';
import { ShotInspector } from '../features/shots/ShotInspector';
import { AnimaticModal } from '../features/storyboard/AnimaticModal';
import { ShotGeneratorModal } from '../features/storyboard/ShotGeneratorModal';
import {
  StoryboardGrid,
  type ShotTemplateId,
} from '../features/storyboard/StoryboardGrid';
import { useWorkspaceShortcuts } from '../hooks/useWorkspaceShortcuts';
import { useProjectStore } from '../store/projectStore';
import { useToastStore } from '../store/toastStore';
import type { BoardViewMode, Scene, Shot } from '../types';
import type { DrawingData } from '../types/drawing';
import { processImageFile } from '../utils/imageProcessing';
import { generateRealisticComposition } from '../utils/shotCompositions';

const DrawingCanvasModal = lazy(
  () => import('../features/storyboard/DrawingCanvasModal'),
);

export function WorkspacePage() {
  const project = useProjectStore((s) => s.project);
  const view = useProjectStore((s) => s.view);
  const selectedSceneId = useProjectStore((s) => s.selectedSceneId);
  const selectedShotId = useProjectStore((s) => s.selectedShotId);
  const saveStatus = useProjectStore((s) => s.saveStatus);
  const saveError = useProjectStore((s) => s.saveError);
  const pastCount = useProjectStore((s) => s.past.length);
  const futureCount = useProjectStore((s) => s.future.length);

  const closeProject = useProjectStore((s) => s.closeProject);
  const setView = useProjectStore((s) => s.setView);
  const selectScene = useProjectStore((s) => s.selectScene);
  const selectShot = useProjectStore((s) => s.selectShot);
  const navigateShot = useProjectStore((s) => s.navigateShot);
  const updateProjectMetadata = useProjectStore((s) => s.updateProjectMetadata);
  const updateProjectSettings = useProjectStore((s) => s.updateProjectSettings);
  const addScene = useProjectStore((s) => s.addScene);
  const updateScene = useProjectStore((s) => s.updateScene);
  const deleteScene = useProjectStore((s) => s.deleteScene);
  const duplicateScene = useProjectStore((s) => s.duplicateScene);
  const toggleSceneCollapsed = useProjectStore((s) => s.toggleSceneCollapsed);
  const reorderScenes = useProjectStore((s) => s.reorderScenes);
  const addShot = useProjectStore((s) => s.addShot);
  const updateShot = useProjectStore((s) => s.updateShot);
  const deleteShot = useProjectStore((s) => s.deleteShot);
  const duplicateShot = useProjectStore((s) => s.duplicateShot);
  const reorderShots = useProjectStore((s) => s.reorderShots);
  const setShotImage = useProjectStore((s) => s.setShotImage);
  const undo = useProjectStore((s) => s.undo);
  const redo = useProjectStore((s) => s.redo);
  const saveNow = useProjectStore((s) => s.saveNow);

  const pushToast = useToastStore((s) => s.pushToast);

  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [showProjectMetaModal, setShowProjectMetaModal] = useState(false);
  const [editingScene, setEditingScene] = useState<Scene | null>(null);
  const [drawingTarget, setDrawingTarget] = useState<{
    sceneId: string;
    shotId: string;
  } | null>(null);
  const [generatorTarget, setGeneratorTarget] = useState<{
    sceneId: string;
    shotId: string;
  } | null>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showAnimaticModal, setShowAnimaticModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);

  const activeScene = useMemo(
    () => project?.scenes.find((s) => s.id === selectedSceneId) ?? project?.scenes[0] ?? null,
    [project, selectedSceneId],
  );

  const activeShot = useMemo(
    () => activeScene?.shots.find((sh) => sh.id === selectedShotId) ?? null,
    [activeScene, selectedShotId],
  );

  const getPreviousShotFor = useCallback(
    (sceneId: string, shotId: string): Shot | null => {
      if (!project) return null;
      const flat: Shot[] = [];
      for (const sc of project.scenes) {
        for (const sh of sc.shots) {
          flat.push(sh);
        }
      }
      const idx = flat.findIndex((sh) => sh.id === shotId);
      if (idx > 0) return flat[idx - 1] ?? null;
      // Fallback: check within same scene
      const scene = project.scenes.find((s) => s.id === sceneId);
      const sIdx = scene?.shots.findIndex((sh) => sh.id === shotId) ?? -1;
      return sIdx > 0 ? (scene?.shots[sIdx - 1] ?? null) : null;
    },
    [project],
  );

  const activePreviousShot = useMemo(() => {
    if (!activeScene || !activeShot) return null;
    return getPreviousShotFor(activeScene.id, activeShot.id);
  }, [activeScene, activeShot, getPreviousShotFor]);

  const drawingTargetData = useMemo(() => {
    if (!project || !drawingTarget) return null;
    const sc = project.scenes.find((s) => s.id === drawingTarget.sceneId);
    const sh = sc?.shots.find((item) => item.id === drawingTarget.shotId);
    if (!sc || !sh) return null;
    return {
      scene: sc,
      shot: sh,
      previousShot: getPreviousShotFor(sc.id, sh.id),
    };
  }, [project, drawingTarget, getPreviousShotFor]);

  const generatorTargetData = useMemo(() => {
    if (!project || !generatorTarget) return null;
    const sc = project.scenes.find((s) => s.id === generatorTarget.sceneId);
    const sh = sc?.shots.find((item) => item.id === generatorTarget.shotId);
    if (!sc || !sh) return null;
    return { scene: sc, shot: sh };
  }, [project, generatorTarget]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (useProjectStore.getState().saveStatus === 'saving') {
        void useProjectStore.getState().saveNow();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
    };
  }, []);

  useEffect(() => {
    if (!selectedShotId || view !== 'storyboard') return;
    const el = document.querySelector(`[data-shot-id="${selectedShotId}"]`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedShotId, view]);

  const handleSelectScene = useCallback(
    (sceneId: string) => {
      selectScene(sceneId);
      const section = document.getElementById(`scene-section-${sceneId}`);
      if (section && typeof section.scrollIntoView === 'function') {
        section.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
    },
    [selectScene],
  );

  const handleUploadFile = useCallback(
    async (sceneId: string, shotId: string, file: File) => {
      try {
        const processed = await processImageFile(file);
        const stored = await dexieProjectRepository.saveImage(
          processed.blob,
          processed.width,
          processed.height,
          processed.mimeType,
        );
        setShotImage(sceneId, shotId, stored.id);
        pushToast({
          variant: 'success',
          title: 'Frame uploaded',
          description: `Resized to ${processed.width}×${processed.height} and saved locally.`,
        });
      } catch (err) {
        pushToast({
          variant: 'error',
          title: 'Image upload failed',
          description:
            err instanceof Error ? err.message : 'Unable to process the selected image.',
        });
      }
    },
    [setShotImage, pushToast],
  );

  const handleClearFrame = useCallback(
    (sceneId: string, shotId: string) => {
      updateShot(
        sceneId,
        shotId,
        { imageId: undefined, drawing: undefined, sketchFilter: undefined },
        `shot:${shotId}:clear-frame`,
      );
    },
    [updateShot],
  );

  const handleToggleSketchFilter = useCallback(
    (sceneId: string, shotId: string) => {
      const sc = project?.scenes.find((s) => s.id === sceneId);
      const sh = sc?.shots.find((item) => item.id === shotId);
      if (!sh) return;
      updateShot(
        sceneId,
        shotId,
        { sketchFilter: !sh.sketchFilter },
        `shot:${shotId}:sketchFilter`,
      );
    },
    [project, updateShot],
  );

  const handleCopyPreviousFrame = useCallback(
    (sceneId: string, shotId: string) => {
      const prev = getPreviousShotFor(sceneId, shotId);
      if (!prev) return;
      updateShot(
        sceneId,
        shotId,
        {
          imageId: prev.imageId,
          sketchFilter: prev.sketchFilter,
          drawing: prev.drawing ? structuredClone(prev.drawing) : undefined,
        },
        `shot:${shotId}:copy-prev`,
      );
      pushToast({
        variant: 'info',
        title: 'Copied previous frame',
        description: `Duplicated visual frame from Shot ${prev.number}.`,
      });
    },
    [getPreviousShotFor, updateShot, pushToast],
  );

  const handleAutoSketch = useCallback(
    (sceneId: string, shotId: string) => {
      if (!project) return;
      const sc = project.scenes.find((s) => s.id === sceneId);
      const sh = sc?.shots.find((item) => item.id === shotId);
      if (!sh) return;
      const drawing = generateRealisticComposition(
        sh.shotType,
        project.aspectRatio,
        sh.movement,
        sh.angle,
      );
      updateShot(
        sceneId,
        shotId,
        { drawing, imageId: undefined, sketchFilter: undefined },
        `shot:${shotId}:auto-sketch`,
      );
    },
    [project, updateShot],
  );

  const handleApplyGeneratedImage = useCallback(
    async (
      sceneId: string,
      shotId: string,
      generated: { blob: Blob; mimeType: string; width: number; height: number },
    ) => {
      try {
        const stored = await dexieProjectRepository.saveImage(
          generated.blob,
          generated.width,
          generated.height,
          generated.mimeType,
        );
        updateShot(
          sceneId,
          shotId,
          { imageId: stored.id, sketchFilter: undefined },
          `shot:${shotId}:generated-image`,
        );
        pushToast({
          variant: 'success',
          title: 'Frame generated',
          description: `Rendered ${generated.width}×${generated.height} storyboard frame locally.`,
        });
      } catch (err) {
        pushToast({
          variant: 'error',
          title: 'Image generation failed',
          description:
            err instanceof Error ? err.message : 'Unable to save generated frame.',
        });
      }
    },
    [updateShot, pushToast],
  );

  const handleApplyTemplate = useCallback(
    (templateId: ShotTemplateId) => {
      if (!project) return;
      const targetSceneId = activeScene?.id;
      const ar = project.aspectRatio;
      if (templateId === 'wide-establishing') {
        addShot(targetSceneId, {
          shotType: 'Extreme Wide',
          angle: 'Eye Level',
          lens: '24mm',
          movement: 'Static',
          duration: 5,
          action: 'Establishing wide of location and geography.',
          drawing: generateRealisticComposition('Extreme Wide', ar, 'Static'),
        });
      } else if (templateId === 'ots-pair') {
        addShot(targetSceneId, {
          shotType: 'Over-the-Shoulder',
          angle: 'Eye Level',
          lens: '50mm',
          movement: 'Static',
          duration: 3,
          action: 'OTS Character A looking toward Character B.',
          drawing: generateRealisticComposition('Over-the-Shoulder', ar, 'Static'),
        });
        addShot(targetSceneId, {
          shotType: 'Over-the-Shoulder',
          angle: 'Eye Level',
          lens: '50mm',
          movement: 'Static',
          duration: 3,
          action: 'Reverse OTS Character B responding.',
          drawing: generateRealisticComposition('Over-the-Shoulder', ar, 'Static'),
        });
      } else if (templateId === 'cu-reaction') {
        addShot(targetSceneId, {
          shotType: 'Close-Up',
          angle: 'Eye Level',
          lens: '85mm',
          movement: 'Dolly In',
          duration: 3,
          action: 'Tight facial reaction.',
          drawing: generateRealisticComposition('Close-Up', ar, 'Dolly In'),
        });
      } else if (templateId === 'insert') {
        addShot(targetSceneId, {
          shotType: 'Insert',
          angle: 'High',
          lens: '65mm',
          movement: 'Static',
          duration: 2,
          action: 'Detail insert on key prop.',
          drawing: generateRealisticComposition('Insert', ar, 'Static'),
        });
      }
    },
    [project, activeScene?.id, addShot],
  );

  const handleSaveDrawing = useCallback(
    (drawing: DrawingData) => {
      if (!drawingTarget) return;
      updateShot(
        drawingTarget.sceneId,
        drawingTarget.shotId,
        {
          drawing,
          imageId: undefined,
          sketchFilter: undefined,
        },
        `shot:${drawingTarget.shotId}:drawing`,
      );
    },
    [drawingTarget, updateShot],
  );

  const handleExportJson = useCallback(async () => {
    if (!project) return;
    try {
      await saveNow();
      const bundle = await dexieProjectRepository.exportProjectBundle(project.id);
      const json = JSON.stringify(bundle, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = project.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      a.href = url;
      a.download = `${slug || 'storyboard'}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      pushToast({
        variant: 'success',
        title: 'JSON exported',
        description: `Downloaded ${a.download}`,
      });
    } catch {
      pushToast({
        variant: 'error',
        title: 'JSON export failed',
        description: 'Could not bundle the project for export.',
      });
    }
  }, [project, saveNow, pushToast]);

  const anyModalOpen =
    showProjectMetaModal ||
    Boolean(editingScene) ||
    Boolean(drawingTarget) ||
    Boolean(generatorTarget) ||
    showPdfModal ||
    showAnimaticModal ||
    showShortcutsModal;

  useWorkspaceShortcuts({
    enabled: Boolean(project) && !anyModalOpen,
    onNewShot: () => {
      addShot(activeScene?.id);
    },
    onDeleteShot: () => {
      if (activeScene && activeShot) {
        deleteShot(activeScene.id, activeShot.id);
      }
    },
    onDuplicateShot: () => {
      if (activeScene && activeShot) {
        duplicateShot(activeScene.id, activeShot.id);
      }
    },
    onSaveNow: () => {
      void saveNow();
    },
    onNavigateShot: navigateShot,
    onUndo: undo,
    onRedo: redo,
  });

  if (!project) return null;

  const gridZoom = project.settings.gridZoom ?? 1;
  const viewMode: BoardViewMode = project.settings.viewMode ?? 'grid';

  return (
    <div className="h-screen flex flex-col bg-[#0b0c0f] text-[#ededf0] overflow-hidden">
      {/* Compact Top Bar */}
      <header className="h-11 shrink-0 bg-[#101217] border-b border-[#1e212b] px-2.5 sm:px-3 flex items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={closeProject}
            title="Back to Projects Dashboard"
            aria-label="Back to Projects Dashboard"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs text-[#9ca3af] hover:text-[#ededf0] hover:bg-[#191c24] rounded transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Projects</span>
          </button>

          {view === 'storyboard' && (
            <button
              type="button"
              onClick={() => setShowLeftPanel((v) => !v)}
              title={showLeftPanel ? 'Collapse scenes panel' : 'Expand scenes panel'}
              aria-label="Toggle scenes panel"
              className="p-1 text-[#8f96a3] hover:text-[#ededf0] hover:bg-[#191c24] rounded"
            >
              {showLeftPanel ? (
                <PanelLeftClose className="w-3.5 h-3.5" />
              ) : (
                <PanelLeftOpen className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowProjectMetaModal(true)}
            title="Edit project details & aspect ratio"
            className="flex items-center gap-1.5 min-w-0 hover:bg-[#181b22] px-1.5 py-0.5 rounded transition-colors text-left"
          >
            <span className="text-xs font-semibold text-[#ededf0] truncate max-w-[130px] sm:max-w-[200px]">
              {project.title}
            </span>
            <span className="hidden sm:inline px-1.5 py-0.5 text-[10px] font-mono bg-[#181b22] border border-[#2a2e3a] text-[#d4a259] rounded">
              {project.aspectRatio}
            </span>
            <Settings2 className="w-3 h-3 text-[#7c8494] shrink-0" />
          </button>

          <div
            data-testid="save-status"
            className="hidden xl:flex items-center gap-1 pl-1 text-[11px]"
          >
            {saveStatus === 'saving' ? (
              <span className="inline-flex items-center gap-1 text-[#d4a259]">
                <Loader2 className="w-3 h-3 animate-spin" />
                Saving…
              </span>
            ) : saveStatus === 'error' ? (
              <button
                type="button"
                onClick={() => void saveNow()}
                title={saveError ?? 'Save failed. Click to retry.'}
                className="inline-flex items-center gap-1 text-red-400 hover:underline"
              >
                <AlertCircle className="w-3 h-3" />
                Save failed
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#6f7787]">
                <Check className="w-3 h-3 text-emerald-500/80" />
                Saved
              </span>
            )}
          </div>
        </div>

        {/* Center: Primary View & Board Mode Switcher */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-[#090a0d] border border-[#232631] rounded p-0.5">
            <button
              type="button"
              onClick={() => setView('storyboard')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                view === 'storyboard'
                  ? 'bg-[#1c2029] text-[#ededf0]'
                  : 'text-[#8f96a3] hover:text-[#cbd5e1]'
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              <span className="hidden sm:inline">Storyboard</span>
            </button>
            <button
              type="button"
              onClick={() => setView('shotlist')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                view === 'shotlist'
                  ? 'bg-[#1c2029] text-[#ededf0]'
                  : 'text-[#8f96a3] hover:text-[#cbd5e1]'
              }`}
            >
              <List className="w-3 h-3" />
              <span className="hidden sm:inline">Shot List</span>
            </button>
          </div>

          {view === 'storyboard' && (
            <div className="hidden md:flex items-center bg-[#090a0d] border border-[#232631] rounded p-0.5">
              {(
                [
                  { id: 'grid', label: 'Grid', icon: LayoutGrid },
                  { id: 'filmstrip', label: 'Filmstrip', icon: Film },
                  { id: 'single', label: 'Single', icon: Square },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateProjectSettings({ viewMode: id })}
                  title={`${label} view`}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded transition-colors ${
                    viewMode === id
                      ? 'bg-[#d4a259]/20 text-[#d4a259]'
                      : 'text-[#8f96a3] hover:text-[#cbd5e1]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}

          {view === 'storyboard' && viewMode !== 'single' && (
            <div className="hidden lg:flex items-center gap-1.5 bg-[#14171d] border border-[#232631] rounded px-2 py-0.5">
              <span className="text-[10px] text-[#7c8494]">Size</span>
              <input
                type="range"
                min={0.75}
                max={1.55}
                step={0.05}
                value={gridZoom}
                onChange={(e) =>
                  updateProjectSettings({ gridZoom: Number(e.target.value) })
                }
                aria-label="Frame size slider"
                className="w-16 accent-[#d4a259]"
              />
            </div>
          )}
        </div>

        {/* Right Compact Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowAnimaticModal(true)}
            title="Play Animatic Preview"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#d4a259] bg-[#16181f] hover:bg-[#1f222c] border border-[#2a2e3a] rounded"
          >
            <Play className="w-3 h-3" />
            <span className="hidden xl:inline">Animatic</span>
          </button>

          <button
            type="button"
            onClick={undo}
            disabled={pastCount === 0}
            title="Undo (Ctrl/Cmd+Z)"
            aria-label="Undo"
            className="p-1 text-[#cbd5e1] disabled:opacity-35 bg-[#16181f] hover:bg-[#1f222c] border border-[#262a35] rounded"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={futureCount === 0}
            title="Redo (Ctrl/Cmd+Shift+Z)"
            aria-label="Redo"
            className="p-1 text-[#cbd5e1] disabled:opacity-35 bg-[#16181f] hover:bg-[#1f222c] border border-[#262a35] rounded"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => void handleExportJson()}
            title="Export project JSON"
            aria-label="Export project JSON"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#cbd5e1] bg-[#16181f] hover:bg-[#1f222c] border border-[#262a35] rounded"
          >
            <Download className="w-3 h-3" />
            <span className="hidden lg:inline">JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPdfModal(true)}
            title="Export PDF"
            aria-label="Export PDF"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#cbd5e1] bg-[#16181f] hover:bg-[#1f222c] border border-[#262a35] rounded"
          >
            <FileDown className="w-3 h-3" />
            <span className="hidden lg:inline">PDF</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShortcutsModal(true)}
            title="Keyboard shortcuts"
            aria-label="Keyboard shortcuts"
            className="hidden sm:inline-flex p-1 text-[#8f96a3] hover:text-[#ededf0] bg-[#16181f] hover:bg-[#1f222c] border border-[#262a35] rounded"
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>

          {view === 'storyboard' && (
            <>
              <button
                type="button"
                onClick={() => addShot(activeScene?.id)}
                title="New shot (N)"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Shot</span>
              </button>
              <button
                type="button"
                onClick={() => setShowRightPanel((v) => !v)}
                title={showRightPanel ? 'Collapse inspector' : 'Expand inspector'}
                aria-label="Toggle inspector panel"
                className="p-1 text-[#8f96a3] hover:text-[#ededf0] hover:bg-[#191c24] rounded"
              >
                {showRightPanel ? (
                  <PanelRightClose className="w-3.5 h-3.5" />
                ) : (
                  <PanelRightOpen className="w-3.5 h-3.5" />
                )}
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Content */}
      {view === 'shotlist' ? (
        <ShotListView
          project={project}
          onOpenPdfModal={() => setShowPdfModal(true)}
          onJumpToStoryboard={(sceneId, shotId) => {
            selectShot(shotId, sceneId);
            setView('storyboard');
          }}
        />
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {showLeftPanel && (
            <SceneSidebar
              scenes={project.scenes}
              selectedSceneId={activeScene?.id ?? null}
              onSelectScene={handleSelectScene}
              onAddScene={() => addScene()}
              onEditScene={(sc) => setEditingScene(sc)}
              onDuplicateScene={duplicateScene}
              onDeleteScene={deleteScene}
              onToggleCollapse={toggleSceneCollapsed}
              onReorderScenes={reorderScenes}
            />
          )}

          <StoryboardGrid
            project={project}
            viewMode={viewMode}
            selectedSceneId={activeScene?.id ?? null}
            selectedShotId={selectedShotId}
            gridZoom={gridZoom}
            onSelectScene={handleSelectScene}
            onAddScene={() => addScene()}
            onToggleCollapse={toggleSceneCollapsed}
            onAddShot={(sceneId) => addShot(sceneId)}
            onApplyTemplate={handleApplyTemplate}
            onSelectShot={(shotId, sceneId) => selectShot(shotId, sceneId)}
            onNavigateShot={navigateShot}
            onDuplicateShot={duplicateShot}
            onDeleteShot={deleteShot}
            onReorderShots={reorderShots}
            onUploadFile={handleUploadFile}
            onOpenDrawing={(sceneId, shotId) => setDrawingTarget({ sceneId, shotId })}
            onOpenGenerator={(sceneId, shotId) => setGeneratorTarget({ sceneId, shotId })}
            onClearFrame={handleClearFrame}
            onToggleSketchFilter={handleToggleSketchFilter}
            onAutoSketch={handleAutoSketch}
          />

          {showRightPanel && (
            <ShotInspector
              scene={activeScene}
              shot={activeShot}
              previousShot={activePreviousShot}
              aspectRatio={project.aspectRatio}
              onUpdateShot={updateShot}
              onDeleteShot={deleteShot}
              onDuplicateShot={duplicateShot}
              onAddShot={(sceneId) => addShot(sceneId)}
              onUploadFile={handleUploadFile}
              onOpenDrawing={(sceneId, shotId) => setDrawingTarget({ sceneId, shotId })}
              onOpenGenerator={(sceneId, shotId) => setGeneratorTarget({ sceneId, shotId })}
              onClearFrame={handleClearFrame}
              onCopyPreviousFrame={handleCopyPreviousFrame}
              onAutoSketch={handleAutoSketch}
              onEditScene={(sc) => setEditingScene(sc)}
            />
          )}
        </div>
      )}

      {/* Modals */}
      <ProjectFormModal
        open={showProjectMetaModal}
        onClose={() => setShowProjectMetaModal(false)}
        initialProject={project}
        onSubmit={(values) => {
          updateProjectMetadata(values);
        }}
      />

      <SceneEditorModal
        open={Boolean(editingScene)}
        onClose={() => setEditingScene(null)}
        scene={editingScene}
        onSave={updateScene}
      />

      <ExportPdfModal
        open={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        project={project}
        selectedSceneId={activeScene?.id ?? null}
        selectedShotId={activeShot?.id ?? null}
      />

      <AnimaticModal
        open={showAnimaticModal}
        onClose={() => setShowAnimaticModal(false)}
        project={project}
        initialShotId={activeShot?.id ?? null}
      />

      <Modal
        open={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
        title="Keyboard Shortcuts"
        subtitle="Active when not typing in text fields."
        maxWidthClass="max-w-md"
      >
        <div className="divide-y divide-[#1e212a] text-xs">
          {[
            ['N', 'New shot in active scene'],
            ['Delete', 'Delete selected shot'],
            ['Ctrl / Cmd + D', 'Duplicate selected shot'],
            ['Ctrl / Cmd + S', 'Save immediately'],
            ['Left / Right Arrow', 'Navigate between shots'],
            ['Ctrl / Cmd + Z', 'Undo'],
            ['Ctrl / Cmd + Shift + Z', 'Redo'],
            ['Space (Drawing)', 'Pan canvas while dragging'],
            ['Space (Animatic)', 'Play / Pause animatic'],
            ['Esc', 'Close active modal'],
          ].map(([keys, desc]) => (
            <div key={keys} className="py-2 flex items-center justify-between gap-4">
              <span className="text-[#cbd5e1]">{desc}</span>
              <kbd className="px-2 py-0.5 font-mono text-[11px] bg-[#181b22] border border-[#2b303c] rounded text-[#d4a259]">
                {keys}
              </kbd>
            </div>
          ))}
        </div>
      </Modal>

      {generatorTargetData && (
        <ShotGeneratorModal
          open={Boolean(generatorTargetData)}
          onClose={() => setGeneratorTarget(null)}
          project={project}
          scene={generatorTargetData.scene}
          shot={generatorTargetData.shot}
          onApplyImage={(generated) =>
            handleApplyGeneratedImage(
              generatorTargetData.scene.id,
              generatorTargetData.shot.id,
              generated,
            )
          }
        />
      )}

      {drawingTargetData && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center text-xs text-[#cbd5e1]">
              Loading drawing canvas…
            </div>
          }
        >
          <DrawingCanvasModal
            open={Boolean(drawingTargetData)}
            onClose={() => setDrawingTarget(null)}
            shotLabel={`SC ${drawingTargetData.scene.number}.${drawingTargetData.shot.number}`}
            shotType={drawingTargetData.shot.shotType}
            shotMovement={drawingTargetData.shot.movement}
            aspectRatio={project.aspectRatio}
            initialDrawing={drawingTargetData.shot.drawing}
            hasUploadedImage={Boolean(drawingTargetData.shot.imageId)}
            previousShot={drawingTargetData.previousShot}
            onCopyPreviousFrame={() =>
              handleCopyPreviousFrame(
                drawingTargetData.scene.id,
                drawingTargetData.shot.id,
              )
            }
            onSave={handleSaveDrawing}
          />
        </Suspense>
      )}
    </div>
  );
}
