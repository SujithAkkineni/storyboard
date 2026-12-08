import { useMemo } from 'react';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Pencil,
  Plus,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ShotFrameThumbnail } from '../../components/ShotFrameThumbnail';
import type { BoardViewMode, Project, Scene, Shot } from '../../types';
import { formatDuration, formatSceneSlugline } from '../../utils/projectHelpers';
import { ShotCard } from '../shots/ShotCard';

export type ShotTemplateId = 'wide-establishing' | 'ots-pair' | 'cu-reaction' | 'insert';

interface SceneGridSectionProps {
  scene: Scene;
  project: Project;
  viewMode: BoardViewMode;
  selectedSceneId: string | null;
  selectedShotId: string | null;
  gridZoom: number;
  onSelectScene: (sceneId: string) => void;
  onToggleCollapse: (sceneId: string) => void;
  onAddShot: (sceneId: string) => void;
  onSelectShot: (shotId: string, sceneId: string) => void;
  onDuplicateShot: (sceneId: string, shotId: string) => void;
  onDeleteShot: (sceneId: string, shotId: string) => void;
  onReorderShots: (sceneId: string, fromIndex: number, toIndex: number) => void;
  onUploadFile: (sceneId: string, shotId: string, file: File) => Promise<void>;
  onOpenDrawing: (sceneId: string, shotId: string) => void;
  onOpenGenerator: (sceneId: string, shotId: string) => void;
  onClearFrame: (sceneId: string, shotId: string) => void;
  onToggleSketchFilter: (sceneId: string, shotId: string) => void;
  onAutoSketch: (sceneId: string, shotId: string) => void;
}

function SceneGridSection({
  scene,
  project,
  viewMode,
  selectedSceneId,
  selectedShotId,
  gridZoom,
  onSelectScene,
  onToggleCollapse,
  onAddShot,
  onSelectShot,
  onDuplicateShot,
  onDeleteShot,
  onReorderShots,
  onUploadFile,
  onOpenDrawing,
  onOpenGenerator,
  onClearFrame,
  onToggleSketchFilter,
  onAutoSketch,
}: SceneGridSectionProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const totalSceneDuration = useMemo(
    () => scene.shots.reduce((acc, s) => acc + (Number(s.duration) || 0), 0),
    [scene.shots],
  );

  const minCardWidth = Math.round(255 * gridZoom);
  const filmstripCardWidth = Math.round(290 * gridZoom);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const fromIndex = scene.shots.findIndex((sh) => sh.id === active.id);
    const toIndex = scene.shots.findIndex((sh) => sh.id === over.id);
    if (fromIndex !== -1 && toIndex !== -1) {
      onReorderShots(scene.id, fromIndex, toIndex);
    }
  };

  return (
    <section
      id={`scene-section-${scene.id}`}
      className={`rounded border transition-colors ${
        selectedSceneId === scene.id
          ? 'border-[#2d3240] bg-[#0e1014]'
          : 'border-[#1c1f27] bg-[#0c0d11]'
      }`}
    >
      <div className="px-3 py-2 border-b border-[#1c1f27] flex flex-wrap items-center justify-between gap-2 bg-[#12141a] rounded-t">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onToggleCollapse(scene.id)}
            aria-label={scene.collapsed ? `Expand Scene ${scene.number}` : `Collapse Scene ${scene.number}`}
            className="p-0.5 text-[#8f96a3] hover:text-[#ededf0]"
          >
            {scene.collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onSelectScene(scene.id)}
            className="text-left min-w-0 flex items-center gap-2 flex-wrap"
          >
            <span className="text-xs font-mono font-semibold text-[#d4a259]">
              SCENE {scene.number}
            </span>
            <span className="text-xs font-semibold text-[#ededf0] truncate">
              {scene.heading}
            </span>
            <span className="text-[11px] font-mono text-[#7c8494]">
              {formatSceneSlugline(scene)}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-[#7c8494] font-mono">
            {scene.shots.length} {scene.shots.length === 1 ? 'shot' : 'shots'} ·{' '}
            {formatDuration(totalSceneDuration)}
          </span>
          <button
            type="button"
            onClick={() => onAddShot(scene.id)}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[#1a1d25] hover:bg-[#242834] border border-[#2c303e] text-[#ededf0] rounded transition-colors"
          >
            <Plus className="w-3 h-3 text-[#d4a259]" />
            Add Shot
          </button>
        </div>
      </div>

      {(!scene.collapsed || scene.shots.length === 0) && (
        <div className="p-3">
          {scene.shots.length === 0 ? (
            <div className="border border-dashed border-[#262a36] rounded py-8 px-4 text-center space-y-2.5 bg-[#0b0c10]">
              <p className="text-xs font-medium text-[#cbd5e1]">
                Scene {scene.number} ({scene.heading}) has no shots yet.
              </p>
              <p className="text-[11px] text-[#7c8494]">
                Add a shot to start storyboarding this scene.
              </p>
              <button
                type="button"
                onClick={() => onAddShot(scene.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                + Add Shot
              </button>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={scene.shots.map((sh) => sh.id)}
                strategy={
                  viewMode === 'filmstrip'
                    ? horizontalListSortingStrategy
                    : rectSortingStrategy
                }
              >
                {viewMode === 'filmstrip' ? (
                  <div className="flex items-stretch gap-3 overflow-x-auto pb-2">
                    {scene.shots.map((shot) => (
                      <div
                        key={shot.id}
                        style={{ width: filmstripCardWidth, minWidth: filmstripCardWidth }}
                        className="shrink-0 flex"
                      >
                        <ShotCard
                          sceneId={scene.id}
                          sceneNumber={scene.number}
                          shot={shot}
                          aspectRatio={project.aspectRatio}
                          selected={shot.id === selectedShotId}
                          compactWidthClass="w-full"
                          onSelect={onSelectShot}
                          onDuplicate={onDuplicateShot}
                          onDelete={onDeleteShot}
                          onUploadFile={onUploadFile}
                          onOpenDrawing={onOpenDrawing}
                          onOpenGenerator={onOpenGenerator}
                          onClearFrame={onClearFrame}
                          onToggleSketchFilter={onToggleSketchFilter}
                          onAutoSketch={onAutoSketch}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${minCardWidth}px), 1fr))`,
                    }}
                    className="grid gap-3.5"
                  >
                    {scene.shots.map((shot) => (
                      <ShotCard
                        key={shot.id}
                        sceneId={scene.id}
                        sceneNumber={scene.number}
                        shot={shot}
                        aspectRatio={project.aspectRatio}
                        selected={shot.id === selectedShotId}
                        onSelect={onSelectShot}
                        onDuplicate={onDuplicateShot}
                        onDelete={onDeleteShot}
                        onUploadFile={onUploadFile}
                        onOpenDrawing={onOpenDrawing}
                        onOpenGenerator={onOpenGenerator}
                        onClearFrame={onClearFrame}
                        onToggleSketchFilter={onToggleSketchFilter}
                        onAutoSketch={onAutoSketch}
                      />
                    ))}
                  </div>
                )}
              </SortableContext>
            </DndContext>
          )}
        </div>
      )}
    </section>
  );
}

interface StoryboardGridProps {
  project: Project;
  viewMode: BoardViewMode;
  selectedSceneId: string | null;
  selectedShotId: string | null;
  gridZoom: number;
  onSelectScene: (sceneId: string) => void;
  onAddScene: () => void;
  onToggleCollapse: (sceneId: string) => void;
  onAddShot: (sceneId: string) => void;
  onApplyTemplate: (templateId: ShotTemplateId) => void;
  onSelectShot: (shotId: string, sceneId: string) => void;
  onNavigateShot: (dir: 'prev' | 'next') => void;
  onDuplicateShot: (sceneId: string, shotId: string) => void;
  onDeleteShot: (sceneId: string, shotId: string) => void;
  onReorderShots: (sceneId: string, fromIndex: number, toIndex: number) => void;
  onUploadFile: (sceneId: string, shotId: string, file: File) => Promise<void>;
  onOpenDrawing: (sceneId: string, shotId: string) => void;
  onOpenGenerator: (sceneId: string, shotId: string) => void;
  onClearFrame: (sceneId: string, shotId: string) => void;
  onToggleSketchFilter: (sceneId: string, shotId: string) => void;
  onAutoSketch: (sceneId: string, shotId: string) => void;
}

export function StoryboardGrid({
  project,
  viewMode,
  selectedSceneId,
  selectedShotId,
  gridZoom,
  onSelectScene,
  onAddScene,
  onToggleCollapse,
  onAddShot,
  onApplyTemplate,
  onSelectShot,
  onNavigateShot,
  onDuplicateShot,
  onDeleteShot,
  onReorderShots,
  onUploadFile,
  onOpenDrawing,
  onOpenGenerator,
  onClearFrame,
  onToggleSketchFilter,
  onAutoSketch,
}: StoryboardGridProps) {
  const flatShots = useMemo(() => {
    const list: Array<{ scene: Scene; shot: Shot }> = [];
    for (const sc of project.scenes) {
      for (const sh of sc.shots) {
        list.push({ scene: sc, shot: sh });
      }
    }
    return list;
  }, [project.scenes]);

  const focusedEntry = useMemo(() => {
    if (flatShots.length === 0) return null;
    return (
      flatShots.find((e) => e.shot.id === selectedShotId) ??
      flatShots.find((e) => e.scene.id === selectedSceneId) ??
      flatShots[0] ??
      null
    );
  }, [flatShots, selectedShotId, selectedSceneId]);

  const focusedIndex = focusedEntry
    ? flatShots.findIndex((e) => e.shot.id === focusedEntry.shot.id)
    : -1;

  if (project.scenes.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="border border-dashed border-[#262a36] bg-[#0e1014] rounded-md p-10 text-center max-w-md space-y-3">
          <div className="w-10 h-10 rounded bg-[#161920] border border-[#2a2e3a] flex items-center justify-center text-[#d4a259] mx-auto">
            <Clapperboard className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-semibold text-[#ededf0]">No scenes in this storyboard</h3>
          <p className="text-xs text-[#8f96a3] leading-relaxed">
            Add your first scene to start framing shots, camera specs, dialogue, and audio notes.
          </p>
          <button
            type="button"
            onClick={onAddScene}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Scene
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0b0c0f]">
      {/* Quick Shot Templates Strip */}
      <div className="px-3 py-1.5 bg-[#101217] border-b border-[#1d2029] flex items-center justify-between gap-2 overflow-x-auto shrink-0">
        <div className="flex items-center gap-1.5 text-[11px] shrink-0">
          <span className="inline-flex items-center gap-1 text-[#7c8494] mr-1">
            <Zap className="w-3 h-3 text-[#d4a259]" />
            Templates:
          </span>
          {(
            [
              { id: 'wide-establishing', label: '+ Wide Establishing' },
              { id: 'ots-pair', label: '+ OTS Pair' },
              { id: 'cu-reaction', label: '+ Close-Up Reaction' },
              { id: 'insert', label: '+ Insert' },
            ] as const
          ).map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onApplyTemplate(tpl.id)}
              className="px-2 py-0.5 text-[11px] font-medium bg-[#171921] hover:bg-[#222632] border border-[#262a37] text-[#cbd5e1] rounded whitespace-nowrap transition-colors"
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Board Content Area */}
      {viewMode === 'single' ? (
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center">
          {!focusedEntry ? (
            <div className="border border-dashed border-[#262a36] rounded p-8 text-center space-y-3 max-w-md">
              <p className="text-xs font-medium text-[#cbd5e1]">
                This scene has no shots yet.
              </p>
              <button
                type="button"
                onClick={() => onAddShot(selectedSceneId ?? project.scenes[0]!.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#d4a259] text-[#0a0a0c] rounded"
              >
                <Plus className="w-3.5 h-3.5" />
                + Add Shot
              </button>
            </div>
          ) : (
            <div className="w-full max-w-4xl space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#d4a259]">
                    SCENE {focusedEntry.scene.number} · SHOT {focusedEntry.shot.number}
                  </span>
                  <span className="text-xs text-[#cbd5e1]">
                    {focusedEntry.scene.heading}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={focusedIndex <= 0}
                    onClick={() => onNavigateShot('prev')}
                    aria-label="Previous shot"
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-[#171921] hover:bg-[#222632] disabled:opacity-35 border border-[#282c38] rounded text-[#cbd5e1]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <span className="text-[11px] font-mono text-[#8f96a3] px-1">
                    {focusedIndex + 1} / {flatShots.length}
                  </span>
                  <button
                    type="button"
                    disabled={focusedIndex >= flatShots.length - 1}
                    onClick={() => onNavigateShot('next')}
                    aria-label="Next shot"
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-[#171921] hover:bg-[#222632] disabled:opacity-35 border border-[#282c38] rounded text-[#cbd5e1]"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenDrawing(focusedEntry.scene.id, focusedEntry.shot.id)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded ml-1"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Draw Frame
                  </button>
                  {focusedEntry.shot.imageId && (
                    <button
                      type="button"
                      onClick={() =>
                        onToggleSketchFilter(focusedEntry.scene.id, focusedEntry.shot.id)
                      }
                      aria-pressed={Boolean(focusedEntry.shot.sketchFilter)}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded border ${
                        focusedEntry.shot.sketchFilter
                          ? 'bg-[#d4a259]/20 border-[#d4a259] text-[#d4a259]'
                          : 'bg-[#171921] border-[#282c38] text-[#cbd5e1]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Sketch
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-[#14161b] border border-[#252834] rounded-sm p-4 space-y-3">
                <ShotFrameThumbnail
                  shot={focusedEntry.shot}
                  aspectRatio={project.aspectRatio}
                  className="max-h-[58vh]"
                />
                <div className="pt-2 border-t border-[#222530] space-y-1.5">
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#9ca3af]">
                    <span className="text-[#ededf0] font-semibold">
                      {focusedEntry.shot.shotType}
                    </span>
                    <span>{focusedEntry.shot.angle}</span>
                    <span>{focusedEntry.shot.lens || '—'}</span>
                    <span>{focusedEntry.shot.movement}</span>
                    <span className="text-[#d4a259]">{focusedEntry.shot.duration}s</span>
                  </div>
                  {focusedEntry.shot.action && (
                    <p className="text-sm text-[#e5e7eb] leading-relaxed">
                      {focusedEntry.shot.action}
                    </p>
                  )}
                  {focusedEntry.shot.dialogue && (
                    <p className="text-xs text-[#cbd5e1] italic">
                      {focusedEntry.shot.dialogue}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
          {project.scenes.map((scene) => (
            <SceneGridSection
              key={scene.id}
              scene={scene}
              project={project}
              viewMode={viewMode}
              selectedSceneId={selectedSceneId}
              selectedShotId={selectedShotId}
              gridZoom={gridZoom}
              onSelectScene={onSelectScene}
              onToggleCollapse={onToggleCollapse}
              onAddShot={onAddShot}
              onSelectShot={onSelectShot}
              onDuplicateShot={onDuplicateShot}
              onDeleteShot={onDeleteShot}
              onReorderShots={onReorderShots}
              onUploadFile={onUploadFile}
              onOpenDrawing={onOpenDrawing}
              onOpenGenerator={onOpenGenerator}
              onClearFrame={onClearFrame}
              onToggleSketchFilter={onToggleSketchFilter}
              onAutoSketch={onAutoSketch}
            />
          ))}
        </div>
      )}
    </div>
  );
}
