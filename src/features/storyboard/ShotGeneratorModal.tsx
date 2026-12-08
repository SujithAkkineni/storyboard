import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { Modal } from '../../components/Modal';
import {
  CAMERA_ANGLES,
  CAMERA_MOVEMENTS,
  SHOT_TYPES,
  type CameraAngle,
  type CameraMovement,
  type Project,
  type Scene,
  type Shot,
  type ShotType,
} from '../../types';
import { STORYBOARD_ASSETS } from '../../utils/assetLibrary';
import {
  deriveGeneratorConfigFromShot,
  generateStoryboardImageBlob,
  renderStoryboardFrameCanvas,
  type ForegroundFrameType,
  type GeneratorEnvironment,
  type LightDirection,
  type ShotImageGenConfig,
  type StoryboardRenderStyle,
} from '../../utils/storyboardImageGenerator';

interface ShotGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  scene: Scene;
  shot: Shot;
  onApplyImage: (generated: {
    blob: Blob;
    mimeType: string;
    width: number;
    height: number;
  }) => Promise<void>;
}

export function ShotGeneratorModal({
  open,
  onClose,
  project,
  scene,
  shot,
  onApplyImage,
}: ShotGeneratorModalProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [config, setConfig] = useState<ShotImageGenConfig>(() =>
    deriveGeneratorConfigFromShot(project, scene, shot),
  );
  const [generating, setGenerating] = useState(false);

  const figureAssets = useMemo(
    () => STORYBOARD_ASSETS.filter((a) => a.category === 'figures'),
    [],
  );

  useEffect(() => {
    if (!open) return;
    setConfig(deriveGeneratorConfigFromShot(project, scene, shot));
    setGenerating(false);
  }, [open, project, scene, shot]);

  useEffect(() => {
    if (!open || !previewCanvasRef.current) return;
    renderStoryboardFrameCanvas(previewCanvasRef.current, config, 960);
  }, [open, config]);

  const handleApply = async () => {
    setGenerating(true);
    try {
      const result = await generateStoryboardImageBlob(config);
      await onApplyImage(result);
      onClose();
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Shot Image Generator — SC ${scene.number}.${shot.number}`}
      subtitle="High-resolution procedural storyboard studio (perspective, 4-value chiaroscuro, haze, and lens DOF)."
      maxWidthClass="max-w-5xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Live High-Res Frame Preview */}
        <div className="lg:col-span-7 space-y-3">
          <div className="bg-[#0b0c0f] border border-[#242834] rounded p-3 flex items-center justify-center">
            <canvas
              ref={previewCanvasRef}
              aria-label="Generated storyboard frame preview"
              className="w-full h-auto max-h-[55vh] object-contain border border-black bg-[#f4f2ec] shadow-lg"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9ca3af] bg-[#14161c] border border-[#222631] rounded px-3 py-2">
            <div>
              <span className="font-mono text-[#d4a259] font-semibold">
                {config.shotType}
              </span>{' '}
              · {config.angle} · {config.lensMm}mm · {config.timeOfDay.toUpperCase()} ·{' '}
              {config.style.replace('-', ' ')}
            </div>
            <button
              type="button"
              onClick={() => setConfig(deriveGeneratorConfigFromShot(project, scene, shot))}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-[#1b1e27] hover:bg-[#242834] border border-[#2c313f] rounded text-[#ededf0]"
            >
              <RefreshCw className="w-3 h-3" />
              Sync from Shot
            </button>
          </div>
        </div>

        {/* Studio Parameters */}
        <div className="lg:col-span-5 space-y-3 text-xs max-h-[68vh] overflow-y-auto pr-1">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#d4a259]">
              Render Style
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'charcoal-wash', label: 'Charcoal Wash' },
                  { id: 'noir-ink', label: 'Noir Ink' },
                  { id: 'rough-pencil', label: 'Rough Pencil' },
                ] as Array<{ id: StoryboardRenderStyle; label: string }>
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, style: st.id }))}
                  className={`py-1.5 px-2 rounded border text-[11px] font-medium transition-colors ${
                    config.style === st.id
                      ? 'bg-[#d4a259]/20 border-[#d4a259] text-[#d4a259]'
                      : 'bg-[#0e1014] border-[#262a36] text-[#cbd5e1] hover:bg-[#171a22]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="gen-shot-type" className="block text-[11px] text-[#8f96a3] mb-1">
                Shot Framing
              </label>
              <select
                id="gen-shot-type"
                value={config.shotType}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, shotType: e.target.value as ShotType }))
                }
                className="w-full px-2 py-1.5 bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0]"
              >
                {SHOT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="gen-pose" className="block text-[11px] text-[#8f96a3] mb-1">
                Subject / Pose
              </label>
              <select
                id="gen-pose"
                value={config.poseAssetId}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, poseAssetId: e.target.value }))
                }
                className="w-full px-2 py-1.5 bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0]"
              >
                {figureAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="gen-angle" className="block text-[11px] text-[#8f96a3] mb-1">
                Camera Angle
              </label>
              <select
                id="gen-angle"
                value={config.angle}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, angle: e.target.value as CameraAngle }))
                }
                className="w-full px-2 py-1.5 bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0]"
              >
                {CAMERA_ANGLES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="gen-env" className="block text-[11px] text-[#8f96a3] mb-1">
                Environment
              </label>
              <select
                id="gen-env"
                value={config.environment}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    environment: e.target.value as GeneratorEnvironment,
                  }))
                }
                className="w-full px-2 py-1.5 bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0]"
              >
                <option value="auto-alley">Alley (Wet Asphalt)</option>
                <option value="corridor">Interior Corridor</option>
                <option value="room">Interior Room</option>
                <option value="street">Urban Street</option>
                <option value="minimal">Minimal Studio</option>
              </select>
            </div>

            <div>
              <label htmlFor="gen-tod" className="block text-[11px] text-[#8f96a3] mb-1">
                Time / Lighting Mood
              </label>
              <select
                id="gen-tod"
                value={config.timeOfDay}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    timeOfDay: e.target.value as ShotImageGenConfig['timeOfDay'],
                  }))
                }
                className="w-full px-2 py-1.5 bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0]"
              >
                <option value="night">Night</option>
                <option value="dusk">Dusk / Overcast</option>
                <option value="day">Daylight</option>
              </select>
            </div>

            <div>
              <label htmlFor="gen-light" className="block text-[11px] text-[#8f96a3] mb-1">
                Key Light Direction
              </label>
              <select
                id="gen-light"
                value={config.lightDirection}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    lightDirection: e.target.value as LightDirection,
                  }))
                }
                className="w-full px-2 py-1.5 bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0]"
              >
                <option value="top-left">Top Left Key</option>
                <option value="top-right">Top Right Key</option>
                <option value="backlight">Backlight / Rim</option>
                <option value="overhead">Top Overhead</option>
                <option value="underlit">Low / Underlit</option>
              </select>
            </div>

            <div>
              <label htmlFor="gen-fg" className="block text-[11px] text-[#8f96a3] mb-1">
                Foreground Depth
              </label>
              <select
                id="gen-fg"
                value={config.foreground}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    foreground: e.target.value as ForegroundFrameType,
                  }))
                }
                className="w-full px-2 py-1.5 bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0]"
              >
                <option value="none">None</option>
                <option value="doorframe">Doorway Frame</option>
                <option value="window-mullion">Window Mullion</option>
                <option value="ots-silhouette">OTS Foreground</option>
              </select>
            </div>

            <div>
              <label htmlFor="gen-move" className="block text-[11px] text-[#8f96a3] mb-1">
                Camera Move Arrow
              </label>
              <select
                id="gen-move"
                value={config.movement}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    movement: e.target.value as CameraMovement,
                    showCameraOverlay: e.target.value !== 'Static',
                  }))
                }
                className="w-full px-2 py-1.5 bg-[#0a0b0e] border border-[#272b36] rounded text-[#ededf0]"
              >
                {CAMERA_MOVEMENTS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sliders: Lens Focal Length, Haze, Rain, Grain */}
          <div className="space-y-2 pt-1 border-t border-[#20232d]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#9ca3af] w-24">Lens ({config.lensMm}mm)</span>
              <input
                type="range"
                min={18}
                max={135}
                step={1}
                value={config.lensMm}
                onChange={(e) => setConfig((c) => ({ ...c, lensMm: Number(e.target.value) }))}
                aria-label="Lens focal length"
                className="flex-1 accent-[#d4a259]"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#9ca3af] w-24">
                Atm. Haze ({Math.round(config.hazeAmount * 100)}%)
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(config.hazeAmount * 100)}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, hazeAmount: Number(e.target.value) / 100 }))
                }
                aria-label="Atmospheric haze"
                className="flex-1 accent-[#d4a259]"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#9ca3af] w-24">
                Rain ({Math.round(config.rainAmount * 100)}%)
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(config.rainAmount * 100)}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, rainAmount: Number(e.target.value) / 100 }))
                }
                aria-label="Rain streaks"
                className="flex-1 accent-[#d4a259]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#cbd5e1] cursor-pointer">
            <input
              type="checkbox"
              checked={config.showCameraOverlay}
              onChange={(e) =>
                setConfig((c) => ({ ...c, showCameraOverlay: e.target.checked }))
              }
              className="accent-[#d4a259]"
            />
            Include camera movement arrow overlay
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#22252e]">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#1b1d24] hover:bg-[#242731] border border-[#2d313d] rounded"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleApply()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] disabled:opacity-60 text-[#0a0a0c] rounded"
            >
              {generating ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                  Rendering 1600px…
                </>
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5" />
                  Generate &amp; Apply Frame
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
