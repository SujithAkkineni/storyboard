import { useEffect, useState } from 'react';
import { Circle, Group, Image as KonvaImage, Layer, Line, Rect } from 'react-konva';
import { dexieProjectRepository } from '../../../db';
import type { Shot } from '../../../types';
import type { DrawingData, DrawingGuides } from '../../../types/drawing';
import { KonvaShapeNode } from './KonvaShapeRenderer';

interface KonvaGuidesLayerProps {
  width: number;
  height: number;
  backgroundColor: string;
  guides: DrawingGuides;
  onionSkinEnabled: boolean;
  previousShot: Shot | null;
}

export function KonvaGuidesLayer({
  width,
  height,
  backgroundColor,
  guides,
  onionSkinEnabled,
  previousShot,
}: KonvaGuidesLayerProps) {
  const [prevImg, setPrevImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!onionSkinEnabled || !previousShot?.imageId) {
      setPrevImg(null);
      return;
    }

    let cancelled = false;
    let objUrl: string | null = null;
    void dexieProjectRepository.getImage(previousShot.imageId).then((stored) => {
      if (cancelled || !stored) return;
      objUrl = URL.createObjectURL(stored.blob);
      const img = new window.Image();
      img.onload = () => {
        if (!cancelled) setPrevImg(img);
      };
      img.src = objUrl;
    });

    return () => {
      cancelled = true;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [onionSkinEnabled, previousShot?.imageId]);

  const vpX = guides.vanishingPointX ?? width / 2;
  const vpY = guides.vanishingPointY ?? height / 2;

  const isLightPaper =
    backgroundColor.toLowerCase().startsWith('#f') ||
    backgroundColor.toLowerCase().startsWith('#e') ||
    backgroundColor.toLowerCase() === '#ffffff';
  const guideStroke = isLightPaper ? '#9ca3af' : '#4b5563';

  const prevDrawing: DrawingData | undefined =
    onionSkinEnabled && !previousShot?.imageId ? previousShot?.drawing : undefined;

  return (
    <>
      {/* Paper Background + Onion Skin */}
      <Layer listening={false}>
        <Rect x={0} y={0} width={width} height={height} fill={backgroundColor || '#f7f5f0'} />

        {onionSkinEnabled && prevImg && (
          <KonvaImage
            image={prevImg}
            x={0}
            y={0}
            width={width}
            height={height}
            opacity={0.22}
          />
        )}

        {prevDrawing && (
          <Group opacity={0.2}>
            {prevDrawing.shapes.map((sh) => (
              <KonvaShapeNode
                key={`onion-${sh.id}`}
                shape={sh}
                isSelectTool={false}
                isFillTool={false}
                onSelect={() => {}}
                onFillShape={() => {}}
                onChange={() => {}}
              />
            ))}
          </Group>
        )}
      </Layer>

      {/* Guides Overlay Layer (rendered above drawings at subtle opacity) */}
      <Layer listening={false}>
        {guides.grid && (
          <Group opacity={0.25}>
            {[0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map((f) => (
              <Line
                key={`gv-${f}`}
                points={[width * f, 0, width * f, height]}
                stroke={guideStroke}
                strokeWidth={1}
              />
            ))}
            {[0.25, 0.5, 0.75].map((f) => (
              <Line
                key={`gh-${f}`}
                points={[0, height * f, width, height * f]}
                stroke={guideStroke}
                strokeWidth={1}
              />
            ))}
          </Group>
        )}

        {guides.thirds && (
          <Group opacity={0.45}>
            <Line points={[width / 3, 0, width / 3, height]} stroke={guideStroke} strokeWidth={1.5} dash={[8, 6]} />
            <Line points={[(width * 2) / 3, 0, (width * 2) / 3, height]} stroke={guideStroke} strokeWidth={1.5} dash={[8, 6]} />
            <Line points={[0, height / 3, width, height / 3]} stroke={guideStroke} strokeWidth={1.5} dash={[8, 6]} />
            <Line points={[0, (height * 2) / 3, width, (height * 2) / 3]} stroke={guideStroke} strokeWidth={1.5} dash={[8, 6]} />
          </Group>
        )}

        {guides.vanishingPoint && (
          <Group opacity={0.4}>
            {[
              [0, 0],
              [width * 0.5, 0],
              [width, 0],
              [0, height],
              [width * 0.5, height],
              [width, height],
              [0, height * 0.5],
              [width, height * 0.5],
            ].map(([tx, ty], i) => (
              <Line
                key={`vp-${i}`}
                points={[vpX, vpY, tx ?? 0, ty ?? 0]}
                stroke="#2563eb"
                strokeWidth={1.5}
                dash={[8, 8]}
              />
            ))}
            <Circle x={vpX} y={vpY} radius={6} stroke="#2563eb" strokeWidth={2} fill="#ffffff" />
          </Group>
        )}

        {guides.horizon && (
          <Line
            points={[0, height / 2, width, height / 2]}
            stroke={guideStroke}
            strokeWidth={1.5}
            dash={[12, 8]}
            opacity={0.7}
          />
        )}

        {guides.center && (
          <Group opacity={0.65}>
            <Line points={[width / 2, 0, width / 2, height]} stroke={guideStroke} strokeWidth={1.5} dash={[12, 8]} />
            <Circle
              x={width / 2}
              y={height / 2}
              radius={Math.min(width, height) * 0.04}
              stroke={guideStroke}
              strokeWidth={1.5}
            />
          </Group>
        )}

        {guides.safeArea && (
          <Rect
            x={width * 0.05}
            y={height * 0.05}
            width={width * 0.9}
            height={height * 0.9}
            stroke={guideStroke}
            strokeWidth={1.5}
            dash={[14, 8]}
            opacity={0.5}
          />
        )}
      </Layer>
    </>
  );
}

