import { useRef, useState, type ChangeEvent } from 'react';
import {
  Copy,
  Eraser,
  Film,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { ShotFrameThumbnail } from '../../components/ShotFrameThumbnail';
import {
  CAMERA_ANGLES,
  CAMERA_MOVEMENTS,
  SHOT_TYPES,
  type AspectRatio,
  type CameraAngle,
  type CameraMovement,
  type Scene,
  type Shot,
  type ShotType,
} from '../../types';

interface ShotInspectorProps {
  scene: Scene | null;
  shot: Shot | null;
  previousShot: Shot | null;
  aspectRatio: AspectRatio;
  onUpdateShot: (
    sceneId: string,
    shotId: string,
    patch: Partial<Omit<Shot, 'id' | 'number'>>,
    coalesceKey?: string,
  ) => void;
  onDeleteShot: (sceneId: string, shotId: string) => void;
  onDuplicateShot: (sceneId: string, shotId: string) => void;
  onAddShot: (sceneId?: string) => void;
  onUploadFile: (sceneId: string, shotId: string, file: File) => Promise<void>;
  onOpenDrawing: (sceneId: string, shotId: string) => void;
  onOpenGenerator: (sceneId: string, shotId: string) => void;
  onClearFrame: (sceneId: string, shotId: string) => void;
  onCopyPreviousFrame: (sceneId: string, shotId: string) => void;
  onAutoSketch: (sceneId: string, shotId: string) => void;
  onEditScene: (scene: Scene) => void;
}

export function ShotInspector({
  scene,
  shot,
  previousShot,
  aspectRatio,
  onUpdateShot,
  onDeleteShot,
  onDuplicateShot,
  onAddShot,
  onUploadFile,
  onOpenDrawing,
  onOpenGenerator,
  onClearFrame,
  onCopyPreviousFrame,
  onAutoSketch,
  onEditScene,
}: ShotInspectorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<'shot' | 'scene'>('shot');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && scene && shot) {
      void onUploadFile(scene.id, shot.id, file);
    }
    e.target.value = '';
  };

  if (!scene) {
    return (
      <aside
        aria-label="Inspector"
        className="w-full lg:w-80 shrink-0 bg-[#0e1014] border-t lg:border-t-0 lg:border-l border-[#1e212a] p-4 flex flex-col items-center justify-center text-center"
      >
        <p className="text-xs text-[#7c8494]">Select or create a scene to inspect shots.</p>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Shot and Scene Inspector"
      className="w-full lg:w-80 shrink-0 bg-[#0e1014] border-t lg:border-t-0 lg:border-l border-[#1e212a] flex flex-col max-h-[45vh] lg:max-h-none"
    >
      {/* Inspector Mode Tabs */}
      <div className="px-3 py-2 border-b border-[#1e212a] flex items-center justify-between gap-2 bg-[#12141a]">
        <div className="flex items-center gap-1 bg-[#0a0b0e] p-0.5 rounded border border-[#222530]">
          <button
            type="button"
            onClick={() => setTab('shot')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
              tab === 'shot'
                ? 'bg-[#1e222b] text-[#ededf0]'
                : 'text-[#7c8494] hover:text-[#cbd5e1]'
            }`}
          >
            Shot {shot ? `${scene.number}.${shot.number}` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('scene')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
              tab === 'scene'
                ? 'bg-[#1e222b] text-[#ededf0]'
                : 'text-[#7c8494] hover:text-[#cbd5e1]'
            }`}
          >
            Scene {scene.number}
          </button>
        </div>

        {tab === 'shot' && shot && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDuplicateShot(scene.id, shot.id)}
              title="Duplicate shot (Ctrl/Cmd+D)"
              aria-label="Duplicate selected shot"
              className="p-1 text-[#8f96a3] hover:text-[#ededf0] hover:bg-[#1e222b] rounded"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteShot(scene.id, shot.id)}
              title="Delete shot (Del)"
              aria-label="Delete selected shot"
              className="p-1 text-[#8f96a3] hover:text-red-400 hover:bg-[#1e222b] rounded"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {tab === 'scene' ? (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono text-[#d4a259]">SCENE {scene.number}</div>
              <h3 className="text-sm font-semibold text-[#ededf0] mt-0.5">{scene.heading}</h3>
              <div className="text-[11px] font-mono text-[#8f96a3] mt-0.5">
                {scene.intExt}. {scene.location || 'LOCATION'} - {scene.timeOfDay || 'DAY'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onEditScene(scene)}
              className="px-2.5 py-1 text-[11px] font-medium bg-[#1b1e26] hover:bg-[#252935] border border-[#2d313f] text-[#ededf0] rounded shrink-0"
            >
              Edit Scene
            </button>
          </div>

          {scene.description && (
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-[#7c8494]">Description</div>
              <p className="text-[#cbd5e1] leading-relaxed">{scene.description}</p>
            </div>
          )}

          <div className="space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-[#7c8494]">Characters</div>
            {scene.characters.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {scene.characters.map((ch, idx) => (
                  <span
                    key={`${ch}-${idx}`}
                    className="px-2 py-0.5 bg-[#181b22] border border-[#272b36] rounded text-[11px] text-[#cbd5e1]"
                  >
                    {ch}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[#5a6070] italic">None tagged</p>
            )}
          </div>

          <div className="space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-[#7c8494]">Props</div>
            {scene.props.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {scene.props.map((pr, idx) => (
                  <span
                    key={`${pr}-${idx}`}
                    className="px-2 py-0.5 bg-[#181b22] border border-[#272b36] rounded text-[11px] text-[#cbd5e1]"
                  >
                    {pr}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[#5a6070] italic">None tagged</p>
            )}
          </div>

          {scene.notes && (
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-[#7c8494]">Notes</div>
              <p className="text-[#9ca3af] leading-relaxed">{scene.notes}</p>
            </div>
          )}
        </div>
      ) : !shot ? (
        <div className="flex-1 p-5 flex flex-col items-center justify-center text-center space-y-3">
          <Film className="w-6 h-6 text-[#525866]" />
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#cbd5e1]">No shot selected</p>
            <p className="text-[11px] text-[#7c8494]">
              Select a shot card or add a new shot to Scene {scene.number}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onAddShot(scene.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded"
          >
            <Plus className="w-3.5 h-3.5" />
            New Shot (N)
          </button>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Upload image for selected shot"
          />

          {/* Frame Preview + Visual Actions */}
          <div className="space-y-2">
            <div className="rounded-sm overflow-hidden bg-[#111318] p-1.5 border border-[#242834]">
              <ShotFrameThumbnail shot={shot} aspectRatio={aspectRatio} />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onOpenDrawing(scene.id, shot.id)}
                className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium bg-[#181b23] hover:bg-[#222631] border border-[#2a2e3b] text-[#ededf0] rounded"
              >
                <Pencil className="w-3 h-3 text-[#d4a259]" />
                Draw
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium bg-[#181b23] hover:bg-[#222631] border border-[#2a2e3b] text-[#ededf0] rounded"
              >
                <Upload className="w-3 h-3" />
                Upload
              </button>
              <button
                type="button"
                onClick={() => onClearFrame(scene.id, shot.id)}
                disabled={!shot.imageId && !(shot.drawing && shot.drawing.shapes.length > 0)}
                className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium bg-[#181b23] hover:bg-[#222631] disabled:opacity-40 border border-[#2a2e3b] text-[#cbd5e1] rounded"
              >
                <Eraser className="w-3 h-3" />
                Blank
              </button>
            </div>
            <button
              type="button"
              onClick={() => onOpenGenerator(scene.id, shot.id)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded transition-colors"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Generate Image Studio
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAutoSketch(scene.id, shot.id)}
                title={`Insert B&W realistic template sketch for ${shot.shotType}`}
                className="flex-1 inline-flex items-center justify-center gap-1 py-1 text-[11px] font-medium bg-[#181b23] hover:bg-[#222631] border border-[#2a2e3b] text-[#d4a259] rounded"
              >
                <Sparkles className="w-3 h-3" />
                Template Sketch ({shot.shotType})
              </button>
              {shot.imageId && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateShot(
                      scene.id,
                      shot.id,
                      { sketchFilter: !shot.sketchFilter },
                      `shot:${shot.id}:sketchFilter`,
                    )
                  }
                  aria-pressed={Boolean(shot.sketchFilter)}
                  className={`flex-1 inline-flex items-center justify-center gap-1 py-1 text-[11px] font-medium rounded border ${
                    shot.sketchFilter
                      ? 'bg-[#d4a259]/20 border-[#d4a259] text-[#d4a259]'
                      : 'bg-[#181b23] hover:bg-[#222631] border-[#2a2e3b] text-[#cbd5e1]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  Sketch Look
                </button>
              )}
              {previousShot && (
                <button
                  type="button"
                  onClick={() => onCopyPreviousFrame(scene.id, shot.id)}
                  title="Copy previous shot's drawing or photo for continuity"
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1 text-[11px] font-medium bg-[#181b23] hover:bg-[#222631] border border-[#2a2e3b] text-[#cbd5e1] rounded"
                >
                  <Copy className="w-3 h-3" />
                  Copy Prev
                </button>
              )}
            </div>
          </div>

          {/* Section 1: Shot */}
          <section className="space-y-2.5 pt-2 border-t border-[#1e212a]">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#d4a259]">
              Shot
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="insp-type" className="block text-[11px] text-[#8f96a3] mb-1">
                  Shot Type
                </label>
                <select
                  id="insp-type"
                  value={shot.shotType}
                  onChange={(e) =>
                    onUpdateShot(
                      scene.id,
                      shot.id,
                      { shotType: e.target.value as ShotType },
                      `shot:${shot.id}:shotType`,
                    )
                  }
                  className="w-full px-2 py-1 text-xs bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
                >
                  {SHOT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="insp-angle" className="block text-[11px] text-[#8f96a3] mb-1">
                  Camera Angle
                </label>
                <select
                  id="insp-angle"
                  value={shot.angle}
                  onChange={(e) =>
                    onUpdateShot(
                      scene.id,
                      shot.id,
                      { angle: e.target.value as CameraAngle },
                      `shot:${shot.id}:angle`,
                    )
                  }
                  className="w-full px-2 py-1 text-xs bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
                >
                  {CAMERA_ANGLES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="insp-movement" className="block text-[11px] text-[#8f96a3] mb-1">
                  Movement
                </label>
                <select
                  id="insp-movement"
                  value={shot.movement}
                  onChange={(e) =>
                    onUpdateShot(
                      scene.id,
                      shot.id,
                      { movement: e.target.value as CameraMovement },
                      `shot:${shot.id}:movement`,
                    )
                  }
                  className="w-full px-2 py-1 text-xs bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
                >
                  {CAMERA_MOVEMENTS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label htmlFor="insp-lens" className="block text-[11px] text-[#8f96a3] mb-1">
                    Lens
                  </label>
                  <input
                    id="insp-lens"
                    type="text"
                    value={shot.lens}
                    onChange={(e) =>
                      onUpdateShot(
                        scene.id,
                        shot.id,
                        { lens: e.target.value },
                        `shot:${shot.id}:lens`,
                      )
                    }
                    placeholder="35mm"
                    className="w-full px-2 py-1 text-xs bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="insp-dur" className="block text-[11px] text-[#8f96a3] mb-1">
                    Dur (s)
                  </label>
                  <input
                    id="insp-dur"
                    type="number"
                    min={0}
                    step={0.5}
                    value={shot.duration}
                    onChange={(e) => {
                      const val = Number.parseFloat(e.target.value);
                      onUpdateShot(
                        scene.id,
                        shot.id,
                        { duration: Number.isFinite(val) && val >= 0 ? val : 0 },
                        `shot:${shot.id}:duration`,
                      );
                    }}
                    className="w-full px-2 py-1 text-xs bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Action */}
          <section className="space-y-1.5 pt-2 border-t border-[#1e212a]">
            <label
              htmlFor="insp-action"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#d4a259]"
            >
              Action
            </label>
            <textarea
              id="insp-action"
              rows={3}
              value={shot.action}
              onChange={(e) =>
                onUpdateShot(
                  scene.id,
                  shot.id,
                  { action: e.target.value },
                  `shot:${shot.id}:action`,
                )
              }
              placeholder="Describe visual blocking, staging, and subject action..."
              className="w-full px-2.5 py-1.5 text-xs bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0] placeholder:text-[#525866] focus:border-[#d4a259] focus:outline-none resize-y"
            />
          </section>

          {/* Section 3: Dialogue */}
          <section className="space-y-1.5 pt-2 border-t border-[#1e212a]">
            <label
              htmlFor="insp-dialogue"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#d4a259]"
            >
              Dialogue
            </label>
            <textarea
              id="insp-dialogue"
              rows={2}
              value={shot.dialogue}
              onChange={(e) =>
                onUpdateShot(
                  scene.id,
                  shot.id,
                  { dialogue: e.target.value },
                  `shot:${shot.id}:dialogue`,
                )
              }
              placeholder="CHARACTER: Spoken lines..."
              className="w-full px-2.5 py-1.5 text-xs bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0] placeholder:text-[#525866] focus:border-[#d4a259] focus:outline-none resize-y"
            />
          </section>

          {/* Section 4: Audio */}
          <section className="space-y-1.5 pt-2 border-t border-[#1e212a]">
            <label
              htmlFor="insp-sound"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#d4a259]"
            >
              Audio
            </label>
            <textarea
              id="insp-sound"
              rows={2}
              value={shot.sound}
              onChange={(e) =>
                onUpdateShot(
                  scene.id,
                  shot.id,
                  { sound: e.target.value },
                  `shot:${shot.id}:sound`,
                )
              }
              placeholder="SFX, ambience, foley, music cues..."
              className="w-full px-2.5 py-1.5 text-xs bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0] placeholder:text-[#525866] focus:border-[#d4a259] focus:outline-none resize-y"
            />
          </section>

          {/* Section 5: Notes */}
          <section className="space-y-1.5 pt-2 border-t border-[#1e212a]">
            <label
              htmlFor="insp-notes"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#d4a259]"
            >
              Notes
            </label>
            <textarea
              id="insp-notes"
              rows={2}
              value={shot.notes}
              onChange={(e) =>
                onUpdateShot(
                  scene.id,
                  shot.id,
                  { notes: e.target.value },
                  `shot:${shot.id}:notes`,
                )
              }
              placeholder="Director, lighting, VFX, or continuity notes..."
              className="w-full px-2.5 py-1.5 text-xs bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0] placeholder:text-[#525866] focus:border-[#d4a259] focus:outline-none resize-y"
            />
          </section>
        </div>
      )}
    </aside>
  );
}

