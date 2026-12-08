import { useEffect, useMemo, useState } from 'react';
import {
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { ShotFrameThumbnail } from '../../components/ShotFrameThumbnail';
import type { Project, Scene, Shot } from '../../types';

interface AnimaticModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  initialShotId?: string | null;
}

interface FlatFrame {
  scene: Scene;
  shot: Shot;
}

export function AnimaticModal({
  open,
  onClose,
  project,
  initialShotId,
}: AnimaticModalProps) {
  const frames = useMemo<FlatFrame[]>(() => {
    const list: FlatFrame[] = [];
    for (const scene of project.scenes) {
      for (const shot of scene.shots) {
        list.push({ scene, shot });
      }
    }
    return list;
  }, [project.scenes]);

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [elapsedInShot, setElapsedInShot] = useState(0);

  useEffect(() => {
    if (!open) return;
    const startIdx = initialShotId
      ? Math.max(
          0,
          frames.findIndex((f) => f.shot.id === initialShotId),
        )
      : 0;
    setIndex(startIdx);
    setElapsedInShot(0);
    setPlaying(true);
  }, [open, initialShotId, frames]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setElapsedInShot(0);
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setElapsedInShot(0);
        setIndex((i) => Math.min(frames.length - 1, i + 1));
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, frames.length]);

  useEffect(() => {
    if (!open || !playing || frames.length === 0) return;

    const currentFrame = frames[index];
    const targetDuration = Math.max(0.5, Number(currentFrame?.shot.duration) || 3);
    const intervalMs = 50;

    const timer = setInterval(() => {
      setElapsedInShot((prev) => {
        const next = prev + intervalMs / 1000;
        if (next >= targetDuration) {
          if (index < frames.length - 1) {
            setIndex((i) => i + 1);
          } else if (loop) {
            setIndex(0);
          } else {
            setPlaying(false);
          }
          return 0;
        }
        return next;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [open, playing, index, frames, loop]);

  if (!open) return null;

  const current = frames[index] ?? null;
  const currentDuration = Math.max(0.5, Number(current?.shot.duration) || 3);
  const progressPct = Math.min(100, (elapsedInShot / currentDuration) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Animatic Preview"
      className="fixed inset-0 z-50 bg-[#08090c] flex flex-col no-print"
    >
      {/* Top Bar */}
      <div className="px-4 py-2.5 bg-[#101217] border-b border-[#20232d] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-[#ededf0]">
            {project.title} — Animatic Preview
          </span>
          {current && (
            <span className="text-xs font-mono text-[#d4a259]">
              SC {current.scene.number}.{current.shot.number} ({index + 1}/{frames.length})
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close animatic preview"
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs text-[#cbd5e1] bg-[#191c24] hover:bg-[#232732] border border-[#2a2e3b] rounded"
        >
          <X className="w-3.5 h-3.5" />
          Close (Esc)
        </button>
      </div>

      {/* Main Frame Stage */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 overflow-hidden">
        {!current ? (
          <p className="text-xs text-[#8f96a3]">Add shots to preview the animatic sequence.</p>
        ) : (
          <div className="w-full max-w-4xl space-y-3">
            <ShotFrameThumbnail
              shot={current.shot}
              aspectRatio={project.aspectRatio}
              className="max-h-[62vh] shadow-2xl"
            />
            <div className="bg-[#12141a] border border-[#222530] rounded px-4 py-2.5 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 flex-1 min-w-0">
                <div className="text-xs font-mono text-[#d4a259]">
                  SC {current.scene.number}.{current.shot.number} · {current.shot.shotType} ·{' '}
                  {current.shot.lens || '—'} · {current.shot.movement}
                </div>
                {current.shot.action && (
                  <p className="text-xs text-[#ededf0] leading-snug">{current.shot.action}</p>
                )}
                {current.shot.dialogue && (
                  <p className="text-xs text-[#cbd5e1] italic">{current.shot.dialogue}</p>
                )}
              </div>
              <div className="text-xs font-mono text-[#9ca3af] shrink-0">
                {elapsedInShot.toFixed(1)}s / {currentDuration.toFixed(1)}s
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Transport Controls */}
      <div className="px-4 py-3 bg-[#101217] border-t border-[#20232d] flex flex-col gap-2">
        <div className="w-full max-w-4xl mx-auto h-1 bg-[#1e212b] rounded overflow-hidden">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full bg-[#d4a259] transition-[width] duration-75"
          />
        </div>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setElapsedInShot(0);
            }}
            title="Restart"
            aria-label="Restart animatic"
            className="p-2 text-[#cbd5e1] bg-[#181b22] hover:bg-[#222631] border border-[#282c38] rounded"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={index <= 0}
            onClick={() => {
              setElapsedInShot(0);
              setIndex((i) => Math.max(0, i - 1));
            }}
            title="Previous shot"
            aria-label="Previous shot"
            className="p-2 text-[#cbd5e1] disabled:opacity-35 bg-[#181b22] hover:bg-[#222631] border border-[#282c38] rounded"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={frames.length === 0}
            onClick={() => setPlaying((p) => !p)}
            title="Play / Pause (Space)"
            aria-label={playing ? 'Pause animatic' : 'Play animatic'}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            disabled={index >= frames.length - 1}
            onClick={() => {
              setElapsedInShot(0);
              setIndex((i) => Math.min(frames.length - 1, i + 1));
            }}
            title="Next shot"
            aria-label="Next shot"
            className="p-2 text-[#cbd5e1] disabled:opacity-35 bg-[#181b22] hover:bg-[#222631] border border-[#282c38] rounded"
          >
            <SkipForward className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setLoop((l) => !l)}
            aria-pressed={loop}
            title="Loop playback"
            aria-label="Loop playback"
            className={`p-2 rounded border ${
              loop
                ? 'bg-[#d4a259]/20 border-[#d4a259] text-[#d4a259]'
                : 'bg-[#181b22] border-[#282c38] text-[#9ca3af]'
            }`}
          >
            <Repeat className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

