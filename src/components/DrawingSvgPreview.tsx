import { memo } from 'react';
import {
  DEFAULT_DRAWING_LAYERS,
  type DrawingData,
  type DrawingShape,
} from '../types/drawing';
import { getAssetDefinition } from '../utils/assetLibrary';
import {
  buildHatchSegments,
  buildTaperedStrokePolygon,
  buildWavyLinePoints,
} from '../utils/strokeGeometry';

interface DrawingSvgPreviewProps {
  drawing: DrawingData;
  className?: string;
  showGuides?: boolean;
}

function pointsToSvgList(points: number[]): string {
  const pairs: string[] = [];
  for (let i = 0; i < points.length - 1; i += 2) {
    pairs.push(`${points[i]},${points[i + 1]}`);
  }
  return pairs.join(' ');
}

function renderArrowHead(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  strokeWidth: number,
  scaleFactor = 3.5,
): string {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = Math.max(14, strokeWidth * scaleFactor);
  const p1x = x2 - headLen * Math.cos(angle - Math.PI / 6);
  const p1y = y2 - headLen * Math.sin(angle - Math.PI / 6);
  const p2x = x2 - headLen * Math.cos(angle + Math.PI / 6);
  const p2y = y2 - headLen * Math.sin(angle + Math.PI / 6);
  return `${p1x},${p1y} ${x2},${y2} ${p2x},${p2y}`;
}

function getTransformAttr(shape: DrawingShape): string | undefined {
  // Note: rectangle/circle/text/asset/cameraBox store position in x/y or startX/startY,
  // while pencil/line/arrow/shade/cameraArrow use x/y as offset when dragged via Select tool.
  const hasOffset =
    shape.type === 'pencil' ||
    shape.type === 'hatch' ||
    shape.type === 'line' ||
    shape.type === 'arrow' ||
    shape.type === 'shade' ||
    shape.type === 'cameraArrow';

  const tx = hasOffset ? (shape.x ?? 0) : 0;
  const ty = hasOffset ? (shape.y ?? 0) : 0;
  const rot = shape.rotation ?? 0;
  const sx = shape.scaleX ?? 1;
  const sy = shape.scaleY ?? 1;

  if (tx === 0 && ty === 0 && rot === 0 && sx === 1 && sy === 1) {
    return undefined;
  }

  if (hasOffset) {
    return `translate(${tx} ${ty}) rotate(${rot}) scale(${sx} ${sy})`;
  }
  const ox = 'x' in shape && typeof shape.x === 'number' ? shape.x : 0;
  const oy = 'y' in shape && typeof shape.y === 'number' ? shape.y : 0;
  return `translate(${ox} ${oy}) rotate(${rot}) scale(${sx} ${sy}) translate(${-ox} ${-oy})`;
}

function renderShape(shape: DrawingShape, bgColor: string) {
  const opacity = shape.opacity ?? 1;
  const transform = getTransformAttr(shape);

  switch (shape.type) {
    case 'pencil': {
      if (shape.isEraser) {
        const poly = buildTaperedStrokePolygon(
          shape.points,
          shape.strokeWidth,
          shape.pressures,
        );
        return (
          <polygon
            key={shape.id}
            points={pointsToSvgList(poly)}
            fill={bgColor}
            transform={transform}
          />
        );
      }
      if (shape.isGradientWash) {
        return (
          <g key={shape.id} style={{ mixBlendMode: 'multiply' }} transform={transform}>
            {[2.1, 1.4, 0.8].map((mult, idx) => (
              <polyline
                key={idx}
                fill="none"
                stroke={shape.stroke}
                strokeWidth={shape.strokeWidth * mult}
                strokeOpacity={opacity * (idx === 0 ? 0.22 : idx === 1 ? 0.35 : 0.5)}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pointsToSvgList(shape.points)}
              />
            ))}
          </g>
        );
      }
      const poly = buildTaperedStrokePolygon(
        shape.points,
        shape.strokeWidth,
        shape.pressures,
      );
      return (
        <polygon
          key={shape.id}
          points={pointsToSvgList(poly)}
          fill={shape.stroke}
          fillOpacity={opacity}
          style={shape.isMarker ? { mixBlendMode: 'multiply' } : undefined}
          transform={transform}
        />
      );
    }
    case 'hatch': {
      const segs = buildHatchSegments(
        shape.points,
        shape.strokeWidth,
        shape.spacing ?? 11,
        shape.hatchAngleDeg ?? -45,
      );
      return (
        <g key={shape.id} opacity={opacity} transform={transform}>
          {segs.map(([x1, y1, x2, y2], idx) => (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={shape.stroke}
              strokeWidth={Math.max(1.2, shape.strokeWidth * 0.28)}
              strokeLinecap="round"
            />
          ))}
        </g>
      );
    }
    case 'lightShadow': {
      const gradId = `light-grad-${shape.id}`;
      return (
        <g key={shape.id} style={{ mixBlendMode: 'multiply' }} opacity={opacity}>
          <defs>
            <linearGradient
              id={gradId}
              gradientUnits="userSpaceOnUse"
              x1={shape.lightX}
              y1={shape.lightY}
              x2={shape.targetX}
              y2={shape.targetY}
            >
              <stop offset="0%" stopColor="#ffffff" stopOpacity={0} />
              <stop offset="55%" stopColor="#828894" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#1e2026" stopOpacity={0.72} />
            </linearGradient>
          </defs>
          <rect
            x={0}
            y={0}
            width={shape.width}
            height={shape.height}
            fill={`url(#${gradId})`}
          />
        </g>
      );
    }
    case 'shade':
      return (
        <polygon
          key={shape.id}
          points={pointsToSvgList(shape.points)}
          fill={shape.fill}
          fillOpacity={opacity}
          style={shape.isMultiply !== false ? { mixBlendMode: 'multiply' } : undefined}
          transform={transform}
        />
      );
    case 'line':
      return (
        <line
          key={shape.id}
          x1={shape.points[0]}
          y1={shape.points[1]}
          x2={shape.points[2]}
          y2={shape.points[3]}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          strokeOpacity={opacity}
          strokeLinecap="round"
          transform={transform}
        />
      );
    case 'arrow': {
      const [x1, y1, x2, y2] = shape.points;
      return (
        <g key={shape.id} opacity={opacity} transform={transform}>
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={shape.stroke}
            strokeWidth={shape.strokeWidth}
            strokeLinecap="round"
          />
          <polygon
            points={renderArrowHead(x1, y1, x2, y2, shape.strokeWidth)}
            fill={shape.stroke}
          />
        </g>
      );
    }
    case 'cameraArrow': {
      const [x1, y1, x2, y2] = shape.points;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const wavyPts = shape.wavy ? buildWavyLinePoints(x1, y1, x2, y2) : null;
      const headStartX = wavyPts ? (wavyPts[wavyPts.length - 4] ?? x1) : x1;
      const headStartY = wavyPts ? (wavyPts[wavyPts.length - 3] ?? y1) : y1;
      return (
        <g key={shape.id} opacity={opacity} transform={transform}>
          {wavyPts ? (
            <>
              {shape.doubleLine && (
                <polyline
                  fill="none"
                  points={pointsToSvgList(wavyPts)}
                  stroke="#ffffff"
                  strokeWidth={shape.strokeWidth + 4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.8}
                />
              )}
              <polyline
                fill="none"
                points={pointsToSvgList(wavyPts)}
                stroke={shape.stroke}
                strokeWidth={shape.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <>
              {shape.doubleLine && (
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#ffffff"
                  strokeWidth={shape.strokeWidth + 4}
                  strokeLinecap="round"
                  opacity={0.7}
                />
              )}
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={shape.stroke}
                strokeWidth={shape.strokeWidth}
                strokeDasharray="14 8"
                strokeLinecap="round"
              />
            </>
          )}
          <polygon
            points={renderArrowHead(headStartX, headStartY, x2, y2, shape.strokeWidth, 4.2)}
            fill={shape.stroke}
          />
          {shape.label && (
            <g>
              <rect
                x={mx - shape.label.length * 6 - 10}
                y={my - 14}
                width={shape.label.length * 12 + 20}
                height={24}
                rx={4}
                fill="#ffffff"
                stroke={shape.stroke}
                strokeWidth={2}
              />
              <text
                x={mx}
                y={my + 4}
                textAnchor="middle"
                fill={shape.stroke}
                fontSize={14}
                fontFamily="Inter, sans-serif"
                fontWeight="700"
              >
                {shape.label}
              </text>
            </g>
          )}
        </g>
      );
    }
    case 'cameraBox': {
      const scx = shape.startX + shape.startWidth / 2;
      const scy = shape.startY + shape.startHeight / 2;
      const ecx = shape.endX + shape.endWidth / 2;
      const ecy = shape.endY + shape.endHeight / 2;
      const corners: Array<[number, number, number, number]> = [
        [shape.startX, shape.startY, shape.endX, shape.endY],
        [shape.startX + shape.startWidth, shape.startY, shape.endX + shape.endWidth, shape.endY],
        [shape.startX, shape.startY + shape.startHeight, shape.endX, shape.endY + shape.endHeight],
        [
          shape.startX + shape.startWidth,
          shape.startY + shape.startHeight,
          shape.endX + shape.endWidth,
          shape.endY + shape.endHeight,
        ],
      ];
      return (
        <g key={shape.id} opacity={opacity} transform={transform}>
          <rect
            x={shape.startX}
            y={shape.startY}
            width={shape.startWidth}
            height={shape.startHeight}
            fill="none"
            stroke={shape.stroke}
            strokeWidth={shape.strokeWidth}
            strokeDasharray="12 8"
          />
          <rect
            x={shape.endX}
            y={shape.endY}
            width={shape.endWidth}
            height={shape.endHeight}
            fill="none"
            stroke={shape.stroke}
            strokeWidth={shape.strokeWidth}
          />
          {corners.map(([ax, ay, bx, by], idx) => (
            <line
              key={idx}
              x1={ax}
              y1={ay}
              x2={bx}
              y2={by}
              stroke={shape.stroke}
              strokeWidth={2}
              strokeOpacity={0.55}
              strokeDasharray="6 6"
            />
          ))}
          <line
            x1={scx}
            y1={scy}
            x2={ecx}
            y2={ecy}
            stroke={shape.stroke}
            strokeWidth={shape.strokeWidth}
          />
          <polygon
            points={renderArrowHead(scx, scy, ecx, ecy, shape.strokeWidth, 3.6)}
            fill={shape.stroke}
          />
          {shape.label && (
            <g>
              <rect
                x={shape.endX + 8}
                y={shape.endY + 8}
                width={shape.label.length * 10 + 16}
                height={24}
                rx={3}
                fill="#ffffff"
                stroke={shape.stroke}
                strokeWidth={2}
              />
              <text
                x={shape.endX + 16}
                y={shape.endY + 25}
                fill={shape.stroke}
                fontSize={14}
                fontFamily="Inter, sans-serif"
                fontWeight="700"
              >
                {shape.label}
              </text>
            </g>
          )}
        </g>
      );
    }
    case 'rectangle':
      return (
        <rect
          key={shape.id}
          x={shape.x}
          y={shape.y}
          width={shape.width}
          height={shape.height}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          strokeOpacity={opacity}
          fill={shape.fill ?? 'none'}
          fillOpacity={shape.fill ? opacity : undefined}
          transform={transform}
        />
      );
    case 'circle':
      return (
        <circle
          key={shape.id}
          cx={shape.x}
          cy={shape.y}
          r={shape.radius}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          strokeOpacity={opacity}
          fill={shape.fill ?? 'none'}
          fillOpacity={shape.fill ? opacity : undefined}
          transform={transform}
        />
      );
    case 'text':
      return (
        <text
          key={shape.id}
          x={shape.x}
          y={shape.y + shape.fontSize}
          fill={shape.stroke}
          fillOpacity={opacity}
          fontSize={shape.fontSize}
          fontFamily="Inter, sans-serif"
          fontWeight="600"
          transform={transform}
        >
          {shape.text}
        </text>
      );
    case 'asset': {
      const def = getAssetDefinition(shape.assetId);
      if (!def) return null;
      const sx = shape.width / def.viewBoxSize;
      const sy = shape.height / def.viewBoxSize;
      const baseTransform = `translate(${shape.x} ${shape.y}) rotate(${shape.rotation ?? 0}) scale(${(shape.scaleX ?? 1) * sx} ${(shape.scaleY ?? 1) * sy})`;
      const elements =
        def.elements && def.elements.length > 0
          ? def.elements
          : def.paths.map((d) => ({
              d,
              fill: shape.fill ?? shape.stroke,
              stroke: shape.stroke,
              strokeWidth: 1.5,
              opacity: 1,
            }));
      return (
        <g key={shape.id} transform={baseTransform} opacity={opacity}>
          {elements.map((el, idx) => (
            <path
              key={idx}
              d={el.d}
              fill={el.fill ?? 'none'}
              stroke={el.stroke ?? 'none'}
              strokeWidth={el.strokeWidth ?? 1.2}
              opacity={el.opacity ?? 1}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
      );
    }
  }
}

export const DrawingSvgPreview = memo(function DrawingSvgPreview({
  drawing,
  className = 'w-full h-full',
  showGuides = false,
}: DrawingSvgPreviewProps) {
  const { width, height, backgroundColor, shapes, guides } = drawing;
  const bg = backgroundColor || '#f7f5f0';
  const layers = drawing.layers && drawing.layers.length > 0 ? drawing.layers : DEFAULT_DRAWING_LAYERS;

  const isLightPaper =
    bg.toLowerCase().startsWith('#f') ||
    bg.toLowerCase().startsWith('#e') ||
    bg.toLowerCase() === '#ffffff';
  const guideStroke = isLightPaper ? '#9ca3af' : '#4b5563';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      preserveAspectRatio="xMidYMid meet"
      aria-label="Shot storyboard sketch"
    >
      <rect x={0} y={0} width={width} height={height} fill={bg} />

      {layers.map((layer) => {
        if (!layer.visible) return null;
        const layerShapes = shapes.filter(
          (sh) => (sh.layerId ?? 'characters') === layer.id,
        );
        return (
          <g key={layer.id}>
            {layerShapes.map((shape) => renderShape(shape, bg))}
          </g>
        );
      })}

      {showGuides && guides.grid && (
        <g stroke={guideStroke} strokeOpacity={0.25} strokeWidth={1}>
          {[0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map((f) => (
            <line key={`gv-${f}`} x1={width * f} y1={0} x2={width * f} y2={height} />
          ))}
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={`gh-${f}`} x1={0} y1={height * f} x2={width} y2={height * f} />
          ))}
        </g>
      )}

      {showGuides && guides.thirds && (
        <g stroke={guideStroke} strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="8 6">
          <line x1={width / 3} y1={0} x2={width / 3} y2={height} />
          <line x1={(width * 2) / 3} y1={0} x2={(width * 2) / 3} y2={height} />
          <line x1={0} y1={height / 3} x2={width} y2={height / 3} />
          <line x1={0} y1={(height * 2) / 3} x2={width} y2={(height * 2) / 3} />
        </g>
      )}

      {showGuides && guides.vanishingPoint && (
        <g stroke="#3b82f6" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="8 8">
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
            <line
              key={i}
              x1={guides.vanishingPointX ?? width / 2}
              y1={guides.vanishingPointY ?? height / 2}
              x2={tx}
              y2={ty}
            />
          ))}
        </g>
      )}

      {showGuides && guides.horizon && (
        <line
          x1={0}
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke={guideStroke}
          strokeWidth={1.5}
          strokeDasharray="10 8"
        />
      )}
      {showGuides && guides.center && (
        <g stroke={guideStroke} strokeWidth={1.5}>
          <line
            x1={width / 2}
            y1={0}
            x2={width / 2}
            y2={height}
            strokeDasharray="10 8"
          />
          <circle
            cx={width / 2}
            cy={height / 2}
            r={Math.min(width, height) * 0.04}
            fill="none"
          />
        </g>
      )}
      {showGuides && guides.safeArea && (
        <rect
          x={width * 0.05}
          y={height * 0.05}
          width={width * 0.9}
          height={height * 0.9}
          fill="none"
          stroke={guideStroke}
          strokeOpacity={0.45}
          strokeWidth={1.5}
          strokeDasharray="12 8"
        />
      )}
    </svg>
  );
});
