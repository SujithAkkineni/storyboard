import type { DragEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Layers,
  Shapes,
  Trash2,
} from 'lucide-react';
import type { DrawingLayer, DrawingLayerId, DrawingShape } from '../../../types/drawing';
import { STORYBOARD_ASSETS, type StoryboardAssetDef } from '../../../utils/assetLibrary';
import type { EnvironmentPresetId } from '../../../utils/environmentPresets';

interface LayerAndAssetPanelProps {
  layers: DrawingLayer[];
  activeLayerId: DrawingLayerId;
  onSelectLayer: (id: DrawingLayerId) => void;
  onToggleLayerVisibility: (id: DrawingLayerId) => void;
  onMoveLayer: (id: DrawingLayerId, dir: 'up' | 'down') => void;
  selectedShape: DrawingShape | null;
  onFlipSelected: (axis: 'x' | 'y') => void;
  onDeleteSelected: () => void;
  onAssignSelectedLayer: (layerId: DrawingLayerId) => void;
  onInsertAsset: (asset: StoryboardAssetDef) => void;
  onApplyEnvironment: (presetId: EnvironmentPresetId) => void;
}

export function LayerAndAssetPanel({
  layers,
  activeLayerId,
  onSelectLayer,
  onToggleLayerVisibility,
  onMoveLayer,
  selectedShape,
  onFlipSelected,
  onDeleteSelected,
  onAssignSelectedLayer,
  onInsertAsset,
  onApplyEnvironment,
}: LayerAndAssetPanelProps) {
  const figures = STORYBOARD_ASSETS.filter((a) => a.category === 'figures');
  const props = STORYBOARD_ASSETS.filter((a) => a.category === 'props');

  const handleDragStart = (e: DragEvent<HTMLButtonElement>, assetId: string) => {
    e.dataTransfer.setData('application/x-storyboard-asset', assetId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  // Display top-most layer first in UI (standard layer stack order)
  const displayLayers = [...layers].reverse();

  return (
    <aside
      aria-label="Layers and Asset Library"
      className="w-60 shrink-0 bg-[#121318] border-l border-[#222530] flex flex-col overflow-hidden"
    >
      {/* Selected Object Inspector */}
      {selectedShape && (
        <div className="p-2.5 border-b border-[#222530] bg-[#171920] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#d4a259]">
              Selected ({selectedShape.type})
            </span>
            <button
              type="button"
              onClick={onDeleteSelected}
              title="Delete selected (Del)"
              aria-label="Delete selected object"
              className="p-1 text-red-400 hover:bg-red-950/60 rounded"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onFlipSelected('x')}
              title="Flip horizontal"
              className="flex-1 inline-flex items-center justify-center gap-1 py-1 text-[11px] bg-[#1e212a] hover:bg-[#272b36] border border-[#2d313f] rounded text-[#cbd5e1]"
            >
              <FlipHorizontal2 className="w-3 h-3" />
              Flip H
            </button>
            <button
              type="button"
              onClick={() => onFlipSelected('y')}
              title="Flip vertical"
              className="flex-1 inline-flex items-center justify-center gap-1 py-1 text-[11px] bg-[#1e212a] hover:bg-[#272b36] border border-[#2d313f] rounded text-[#cbd5e1]"
            >
              <FlipVertical2 className="w-3 h-3" />
              Flip V
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-[#8f96a3]">Layer:</span>
            <select
              value={selectedShape.layerId ?? 'characters'}
              onChange={(e) => onAssignSelectedLayer(e.target.value as DrawingLayerId)}
              aria-label="Assign selected object to layer"
              className="flex-1 px-1.5 py-0.5 text-[11px] bg-[#0e1014] border border-[#2a2e3a] rounded text-[#ededf0]"
            >
              {layers.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Layers Section */}
      <div className="p-2.5 border-b border-[#222530] space-y-2">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8f96a3]">
          <Layers className="w-3.5 h-3.5 text-[#d4a259]" />
          Frame Layers
        </div>
        <div className="space-y-1">
          {displayLayers.map((layer) => {
            const actualIndex = layers.findIndex((l) => l.id === layer.id);
            const canMoveUp = actualIndex < layers.length - 1;
            const canMoveDown = actualIndex > 0;
            const isActive = activeLayerId === layer.id;

            return (
              <div
                key={layer.id}
                className={`flex items-center justify-between gap-1 px-2 py-1 rounded border text-xs ${
                  isActive
                    ? 'bg-[#1c2029] border-[#d4a259]/60 text-[#ededf0]'
                    : 'bg-[#16181f] border-[#222530] text-[#9ca3af]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleLayerVisibility(layer.id)}
                  title={layer.visible ? 'Hide layer' : 'Show layer'}
                  aria-label={`${layer.visible ? 'Hide' : 'Show'} ${layer.name} layer`}
                  className="p-0.5 text-[#8f96a3] hover:text-[#ededf0]"
                >
                  {layer.visible ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-[#525866]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onSelectLayer(layer.id)}
                  className="flex-1 text-left truncate font-medium text-[11px] px-1"
                >
                  {layer.name}
                </button>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={!canMoveUp}
                    onClick={() => onMoveLayer(layer.id, 'up')}
                    title="Move layer up"
                    aria-label={`Move ${layer.name} layer up`}
                    className="p-0.5 disabled:opacity-25 hover:text-[#ededf0]"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={!canMoveDown}
                    onClick={() => onMoveLayer(layer.id, 'down')}
                    title="Move layer down"
                    aria-label={`Move ${layer.name} layer down`}
                    className="p-0.5 disabled:opacity-25 hover:text-[#ededf0]"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Asset Library */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#8f96a3]">
          <Shapes className="w-3.5 h-3.5 text-[#d4a259]" />
          Assets (Click or Drag)
        </div>

        <div className="space-y-1.5">
          <div className="text-[10px] text-[#6f7787] uppercase tracking-wider">
            Environments (+ Perspective)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'alley', label: 'Alley' },
                { id: 'corridor', label: 'Corridor' },
                { id: 'room', label: 'Room' },
                { id: 'street', label: 'Street' },
              ] as const
            ).map((env) => (
              <button
                key={env.id}
                type="button"
                onClick={() => onApplyEnvironment(env.id)}
                title={`Insert ${env.label} environment with perspective guides`}
                className="py-1.5 px-2 bg-[#16181f] hover:bg-[#1f232d] border border-[#242834] rounded text-[11px] font-medium text-[#cbd5e1] transition-colors"
              >
                {env.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[10px] text-[#6f7787] uppercase tracking-wider">
            Figures ({figures.length})
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {figures.map((asset) => (
              <button
                key={asset.id}
                type="button"
                draggable
                onDragStart={(e) => handleDragStart(e, asset.id)}
                onClick={() => onInsertAsset(asset)}
                title={`Add ${asset.name} silhouette`}
                className="flex flex-col items-center gap-1 p-1.5 bg-[#16181f] hover:bg-[#1f232d] border border-[#242834] rounded text-[10px] text-[#cbd5e1] transition-colors cursor-grab active:cursor-grabbing"
              >
                <svg viewBox="0 0 100 100" className="w-9 h-9 bg-[#f5f5f2] rounded-sm p-0.5 border border-[#2a2e3a]">
                  {asset.elements.map((el, idx) => (
                    <path
                      key={idx}
                      d={el.d}
                      fill={el.fill ?? 'none'}
                      stroke={el.stroke ?? 'none'}
                      strokeWidth={el.strokeWidth ?? 1.2}
                      opacity={el.opacity ?? 1}
                    />
                  ))}
                </svg>
                <span>{asset.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[10px] text-[#6f7787] uppercase tracking-wider">Props &amp; Sets</div>
          <div className="grid grid-cols-3 gap-1.5">
            {props.map((asset) => (
              <button
                key={asset.id}
                type="button"
                draggable
                onDragStart={(e) => handleDragStart(e, asset.id)}
                onClick={() => onInsertAsset(asset)}
                title={`Add ${asset.name}`}
                className="flex flex-col items-center gap-1 p-1.5 bg-[#16181f] hover:bg-[#1f232d] border border-[#242834] rounded text-[10px] text-[#cbd5e1] transition-colors cursor-grab active:cursor-grabbing"
              >
                <svg viewBox="0 0 100 100" className="w-8 h-8 bg-[#f5f5f2] rounded-sm p-0.5 border border-[#2a2e3a]">
                  {asset.elements.map((el, idx) => (
                    <path
                      key={idx}
                      d={el.d}
                      fill={el.fill ?? 'none'}
                      stroke={el.stroke ?? 'none'}
                      strokeWidth={el.strokeWidth ?? 1.2}
                      opacity={el.opacity ?? 1}
                    />
                  ))}
                </svg>
                <span className="truncate w-full text-center">{asset.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

