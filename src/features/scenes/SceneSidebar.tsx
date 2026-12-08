import { memo, useState } from 'react';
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
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import type { Scene } from '../../types';
import { formatSceneSlugline } from '../../utils/projectHelpers';

interface SceneNavItemProps {
  scene: Scene;
  selected: boolean;
  onSelect: (sceneId: string) => void;
  onToggleCollapse: (sceneId: string) => void;
  onEdit: (scene: Scene) => void;
  onDuplicate: (sceneId: string) => void;
  onDelete: (scene: Scene) => void;
}

const SceneNavItem = memo(function SceneNavItem({
  scene,
  selected,
  onSelect,
  onToggleCollapse,
  onEdit,
  onDuplicate,
  onDelete,
}: SceneNavItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: scene.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group rounded border transition-colors ${
        selected
          ? 'bg-[#1a1d24] border-[#d4a259]/50'
          : 'bg-[#121317] border-[#1f222b] hover:border-[#2e3240]'
      }`}
    >
      <div className="flex items-start gap-1 p-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder Scene ${scene.number}`}
          title="Drag to reorder scene"
          className="mt-0.5 p-0.5 text-[#5a6070] hover:text-[#cbd5e1] cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onToggleCollapse(scene.id)}
          aria-label={scene.collapsed ? `Expand Scene ${scene.number}` : `Collapse Scene ${scene.number}`}
          title={scene.collapsed ? 'Expand scene' : 'Collapse scene'}
          className="mt-0.5 p-0.5 text-[#7c8494] hover:text-[#ededf0] shrink-0"
        >
          {scene.collapsed ? (
            <ChevronRight className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelect(scene.id)}
          className="flex-1 min-w-0 text-left focus-visible:outline-none"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-mono font-semibold text-[#d4a259]">
              SC {scene.number}
            </span>
            <span className="text-[10px] text-[#7c8494]">
              {scene.shots.length} {scene.shots.length === 1 ? 'shot' : 'shots'}
            </span>
          </div>
          <div className="text-xs font-medium text-[#ededf0] truncate mt-0.5">
            {scene.heading}
          </div>
          <div className="text-[10px] text-[#7c8494] truncate">
            {formatSceneSlugline(scene)}
          </div>
        </button>
      </div>

      <div className="flex items-center justify-end gap-0.5 px-2 pb-1.5 opacity-80 group-hover:opacity-100">
        <button
          type="button"
          onClick={() => onEdit(scene)}
          title="Edit scene details"
          aria-label={`Edit Scene ${scene.number}`}
          className="p-1 text-[#7c8494] hover:text-[#ededf0] hover:bg-[#232732] rounded"
        >
          <Edit3 className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => onDuplicate(scene.id)}
          title="Duplicate scene"
          aria-label={`Duplicate Scene ${scene.number}`}
          className="p-1 text-[#7c8494] hover:text-[#ededf0] hover:bg-[#232732] rounded"
        >
          <Copy className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(scene)}
          title="Delete scene"
          aria-label={`Delete Scene ${scene.number}`}
          className="p-1 text-[#7c8494] hover:text-red-400 hover:bg-[#232732] rounded"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
});

interface SceneSidebarProps {
  scenes: Scene[];
  selectedSceneId: string | null;
  onSelectScene: (sceneId: string) => void;
  onAddScene: () => void;
  onEditScene: (scene: Scene) => void;
  onDuplicateScene: (sceneId: string) => void;
  onDeleteScene: (sceneId: string) => void;
  onToggleCollapse: (sceneId: string) => void;
  onReorderScenes: (fromIndex: number, toIndex: number) => void;
}

export function SceneSidebar({
  scenes,
  selectedSceneId,
  onSelectScene,
  onAddScene,
  onEditScene,
  onDuplicateScene,
  onDeleteScene,
  onToggleCollapse,
  onReorderScenes,
}: SceneSidebarProps) {
  const [deleteTarget, setDeleteTarget] = useState<Scene | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const fromIndex = scenes.findIndex((s) => s.id === active.id);
    const toIndex = scenes.findIndex((s) => s.id === over.id);
    if (fromIndex !== -1 && toIndex !== -1) {
      onReorderScenes(fromIndex, toIndex);
    }
  };

  return (
    <aside
      aria-label="Scenes navigation"
      className="w-full lg:w-64 shrink-0 bg-[#0e1014] border-b lg:border-b-0 lg:border-r border-[#1e212a] flex flex-col max-h-64 lg:max-h-none"
    >
      <div className="px-3 py-2.5 border-b border-[#1e212a] flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8f96a3]">
          Scenes ({scenes.length})
        </span>
        <button
          type="button"
          onClick={onAddScene}
          title="Add new scene"
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-[#1a1d25] hover:bg-[#242834] border border-[#2a2e3b] text-[#ededf0] rounded transition-colors"
        >
          <Plus className="w-3 h-3 text-[#d4a259]" />
          Scene
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {scenes.length === 0 ? (
          <div className="border border-dashed border-[#252834] rounded p-4 text-center space-y-2">
            <p className="text-xs text-[#8f96a3]">No scenes yet.</p>
            <button
              type="button"
              onClick={onAddScene}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#d4a259] text-[#0a0a0c] rounded"
            >
              <Plus className="w-3.5 h-3.5" />
              Add First Scene
            </button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={scenes.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              {scenes.map((scene) => (
                <SceneNavItem
                  key={scene.id}
                  scene={scene}
                  selected={scene.id === selectedSceneId}
                  onSelect={onSelectScene}
                  onToggleCollapse={onToggleCollapse}
                  onEdit={onEditScene}
                  onDuplicate={onDuplicateScene}
                  onDelete={setDeleteTarget}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteScene(deleteTarget.id);
        }}
        title="Delete Scene"
        description={`Delete Scene ${deleteTarget?.number ?? ''} (${deleteTarget?.heading ?? ''}) and its ${deleteTarget?.shots.length ?? 0} shots? You can undo this with Ctrl/Cmd+Z.`}
        confirmLabel="Delete Scene"
        danger
      />
    </aside>
  );
}

