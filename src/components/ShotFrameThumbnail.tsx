import { memo, useEffect, useState } from 'react';
import { Film, ImageOff } from 'lucide-react';
import type { AspectRatio, Shot } from '../types';
import { getAspectRatioNumber } from '../utils/projectHelpers';
import { renderSketchUrlFromObjectUrl } from '../utils/sketchFilter';
import { useStoredImageUrl } from '../hooks/useStoredImageUrl';
import { DrawingSvgPreview } from './DrawingSvgPreview';

interface ShotFrameThumbnailProps {
  shot: Shot;
  aspectRatio: AspectRatio;
  className?: string;
}

export const ShotFrameThumbnail = memo(function ShotFrameThumbnail({
  shot,
  aspectRatio,
  className = '',
}: ShotFrameThumbnailProps) {
  const { url, missing, loading } = useStoredImageUrl(shot.imageId);
  const [sketchUrl, setSketchUrl] = useState<string | null>(null);
  const ratio = getAspectRatioNumber(aspectRatio);

  useEffect(() => {
    if (!shot.sketchFilter || !shot.imageId || !url) {
      setSketchUrl(null);
      return;
    }
    let cancelled = false;
    void renderSketchUrlFromObjectUrl(shot.imageId, url)
      .then((res) => {
        if (!cancelled) setSketchUrl(res);
      })
      .catch(() => {
        if (!cancelled) setSketchUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [shot.sketchFilter, shot.imageId, url]);

  const activeImgSrc = shot.sketchFilter && sketchUrl ? sketchUrl : url;

  return (
    <div
      style={{ aspectRatio: String(ratio) }}
      className={`relative w-full bg-[#f7f5f0] border border-black overflow-hidden flex items-center justify-center select-none ${className}`}
    >
      {shot.imageId ? (
        loading ? (
          <div className="text-[11px] text-[#6b7280]">Loading frame…</div>
        ) : missing || !url ? (
          <div className="flex flex-col items-center justify-center gap-1 text-[#6b7280] p-2 text-center">
            <ImageOff className="w-5 h-5 text-[#6b7280]" />
            <span className="text-[10px]">Image missing from local store</span>
          </div>
        ) : (
          <img
            src={activeImgSrc ?? url}
            alt={`Shot ${shot.number} frame`}
            className="w-full h-full object-contain bg-[#f7f5f0]"
            draggable={false}
          />
        )
      ) : shot.drawing && shot.drawing.shapes.length > 0 ? (
        <DrawingSvgPreview drawing={shot.drawing} className="w-full h-full" />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 text-[#9ca3af] px-3 text-center">
          <Film className="w-5 h-5 opacity-55" />
          <span className="text-[10px] font-mono tracking-wider uppercase text-[#7c8494]">
            Empty Frame
          </span>
        </div>
      )}
    </div>
  );
});
