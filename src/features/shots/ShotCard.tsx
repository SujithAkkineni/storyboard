import { memo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Copy,
  Eraser,
  GripVertical,
  Pencil,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { ShotFrameThumbnail } from '../../components/ShotFrameThumbnail';
import type { AspectRatio, Shot } from '../../types';

interface ShotCardProps {
  sceneId: string;
  sceneNumber: number;
  shot: Shot;
  aspectRatio: AspectRatio;
  selected: boolean;
  compactWidthClass?: string;
  onSelect: (shotId: string, sceneId: string) => void;
  onDuplicate: (sceneId: string, shotId: string) => void;
  onDelete: (sceneId: string, shotId: string) => void;
  onUploadFile: (sceneId: string, shotId: string, file: File) => Promise<void>;
  onOpenDrawing: (sceneId: string, shotId: string) => void;
  onOpenGenerator: (sceneId: string, shotId: string) => void;
  onClearFrame: (sceneId: string, shotId: string) => void;
  onToggleSketchFilter: (sceneId: string, shotId: string) => void;
  onAutoSketch: (sceneId: string, shotId: string) => void;
}

export const ShotCard = memo(function ShotCard({
  sceneId,
  sceneNumber,
  shot,
  aspectRatio,
  selected,
  compactWidthClass = '',
  onSelect,
  onDuplicate,
  onDelete,
  onUploadFile,
  onOpenDrawing,
  onOpenGenerator,
  onClearFrame,
  onToggleSketchFilter,
  onAutoSketch,
}: ShotCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOverImage, setDragOverImage] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: shot.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void onUploadFile(sceneId, shot.id, file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      e.preventDefault();
      e.stopPropagation();
      setDragOverImage(false);
      const file = e.dataTransfer.files[0];
      if (file) {
        void onUploadFile(sceneId, shot.id, file);
      }
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      setDragOverImage(true);
    }
  };

  const hasFrame = Boolean(shot.imageId) || Boolean(shot.drawing && shot.drawing.shapes.length > 0);

  return (
    <article
      ref={setNodeRef}
      style={style}
      data-shot-id={shot.id}
      onClick={() => onSelect(shot.id, sceneId)}
      className={`group rounded-sm border bg-[#14161b] flex flex-col overflow-hidden transition-colors cursor-pointer ${compactWidthClass} ${
        selected
          ? 'border-[#d4a259] ring-1 ring-[#d4a259]/50'
          : 'border-[#252834] hover:border-[#3c4152]'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        aria-label={`Upload image for Scene ${sceneNumber} Shot ${shot.number}`}
      />

      {/* Top Panel Strip */}
      <div className="px-2 py-1 bg-[#181a21] border-b border-[#222631] flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Reorder Shot ${sceneNumber}.${shot.number}`}
            title="Drag to reorder shot"
            className="p-0.5 text-[#666d7e] hover:text-[#cbd5e1] cursor-grab active:cursor-grabbing"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono font-bold text-[#d4a259]">
            {sceneNumber}.{shot.number}
          </span>
          <span className="text-[11px] font-medium text-[#e5e7eb] truncate">
            {shot.shotType}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {shot.imageId && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSketchFilter(sceneId, shot.id);
              }}
              title="Toggle pencil sketch filter on photo"
              aria-pressed={Boolean(shot.sketchFilter)}
              className={`px-1.5 py-0.5 text-[10px] rounded border ${
                shot.sketchFilter
                  ? 'bg-[#d4a259]/20 border-[#d4a259]/60 text-[#d4a259]'
                  : 'border-transparent text-[#8f96a3] hover:text-[#ededf0]'
              }`}
            >
              Sketch
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate(sceneId, shot.id);
            }}
            title="Duplicate shot (Ctrl/Cmd+D)"
            aria-label={`Duplicate shot ${sceneNumber}.${shot.number}`}
            className="p-1 text-[#7c8494] hover:text-[#ededf0] hover:bg-[#232732] rounded"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(sceneId, shot.id);
            }}
            title="Delete shot (Del)"
            aria-label={`Delete shot ${sceneNumber}.${shot.number}`}
            className="p-1 text-[#7c8494] hover:text-red-400 hover:bg-[#232732] rounded"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Paper-White Framed Storyboard Panel */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={() => setDragOverImage(false)}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onOpenDrawing(sceneId, shot.id);
        }}
        className={`relative p-2 bg-[#111318] border-b border-[#222631] ${
          dragOverImage ? 'ring-2 ring-inset ring-[#d4a259]' : ''
        }`}
      >
        <ShotFrameThumbnail shot={shot} aspectRatio={aspectRatio} />

        {/* Quick Frame Actions Overlay */}
        <div className="absolute inset-x-2 bottom-2 p-1.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex flex-wrap items-center justify-end gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenGenerator(sceneId, shot.id);
            }}
            title="Open Shot Image Generator studio"
            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded"
          >
            <Wand2 className="w-3 h-3" />
            Generate
          </button>
          {!hasFrame && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAutoSketch(sceneId, shot.id);
              }}
              title={`Insert realistic B&W ${shot.shotType} template sketch`}
              className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium bg-[#181b22]/95 hover:bg-[#242834] text-[#d4a259] border border-[#323644] rounded"
            >
              <Sparkles className="w-3 h-3" />
              Template Sketch
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawing(sceneId, shot.id);
            }}
            title="Open storyboard drawing canvas"
            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium bg-[#181b22]/95 hover:bg-[#242834] text-[#ededf0] border border-[#323644] rounded"
          >
            <Pencil className="w-3 h-3 text-[#d4a259]" />
            Draw
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            title="Upload reference photo"
            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium bg-[#181b22]/95 hover:bg-[#242834] text-[#ededf0] border border-[#323644] rounded"
          >
            <Upload className="w-3 h-3" />
            Upload
          </button>
          {shot.imageId && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSketchFilter(sceneId, shot.id);
              }}
              title="Toggle pencil sketch look"
              className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium bg-[#181b22]/95 hover:bg-[#242834] text-[#d4a259] border border-[#323644] rounded"
            >
              <Sparkles className="w-3 h-3" />
            </button>
          )}
          {hasFrame && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClearFrame(sceneId, shot.id);
              }}
              title="Reset to blank frame"
              aria-label="Reset to blank frame"
              className="p-1 text-[10px] bg-[#181b22]/95 hover:bg-red-950/90 text-[#cbd5e1] hover:text-red-300 border border-[#323644] rounded"
            >
              <Eraser className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Caption Area Beneath Frame */}
      <div className="px-2.5 py-2 space-y-1 flex-1 flex flex-col justify-between bg-[#14161b]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono text-[#9ca3af]">
          <span className="text-[#ededf0] font-semibold">{shot.lens || '—'}</span>
          <span>·</span>
          <span>{shot.angle}</span>
          <span>·</span>
          <span>{shot.movement}</span>
          <span className="ml-auto text-[#d4a259]">{shot.duration}s</span>
        </div>

        <p className="text-[11px] text-[#d1d5db] line-clamp-2 leading-snug">
          {shot.action.trim() || (
            <span className="text-[#5a6171] italic">No action description…</span>
          )}
        </p>

        {shot.dialogue.trim() && (
          <p className="text-[10px] text-[#a3aab8] italic line-clamp-1 pt-0.5 border-t border-[#1e212b]">
            {shot.dialogue}
          </p>
        )}
      </div>
    </article>
  );
});
