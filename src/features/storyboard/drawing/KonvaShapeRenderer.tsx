import type Konva from 'konva';
import {
  Arrow,
  Circle,
  Group,
  Label,
  Line,
  Path,
  Rect,
  Tag,
  Text,
} from 'react-konva';
import type { DrawingShape } from '../../../types/drawing';
import { getAssetDefinition } from '../../../utils/assetLibrary';
import {
  buildHatchSegments,
  buildTaperedStrokePolygon,
  buildWavyLinePoints,
} from '../../../utils/strokeGeometry';

interface KonvaShapeNodeProps {
  shape: DrawingShape;
  isSelectTool: boolean;
  isFillTool: boolean;
  onSelect: (id: string, node: Konva.Node) => void;
  onFillShape: (id: string) => void;
  onChange: (id: string, patch: Partial<DrawingShape>) => void;
}

export function KonvaShapeNode({
  shape,
  isSelectTool,
  isFillTool,
  onSelect,
  onFillShape,
  onChange,
}: KonvaShapeNodeProps) {
  const opacity = shape.opacity ?? 1;

  const handleSelectOrFill = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (isFillTool) {
      e.cancelBubble = true;
      onFillShape(shape.id);
      return;
    }
    if (isSelectTool) {
      e.cancelBubble = true;
      onSelect(shape.id, e.currentTarget);
    }
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    const node = e.target;
    if (shape.type === 'cameraBox') {
      const dx = node.x();
      const dy = node.y();
      node.position({ x: 0, y: 0 });
      onChange(shape.id, {
        startX: shape.startX + dx,
        startY: shape.startY + dy,
        endX: shape.endX + dx,
        endY: shape.endY + dy,
      } as Partial<DrawingShape>);
      return;
    }
    onChange(shape.id, {
      x: node.x(),
      y: node.y(),
    } as Partial<DrawingShape>);
  };

  const handleTransformEnd = (e: Konva.KonvaEventObject<Event>) => {
    const node = e.target;
    onChange(shape.id, {
      x: node.x(),
      y: node.y(),
      scaleX: node.scaleX(),
      scaleY: node.scaleY(),
      rotation: node.rotation(),
    } as Partial<DrawingShape>);
  };

  const commonInteraction = {
    id: shape.id,
    name: `shape-${shape.id}`,
    draggable: isSelectTool,
    onClick: handleSelectOrFill,
    onTap: handleSelectOrFill,
    onDragEnd: handleDragEnd,
    onTransformEnd: handleTransformEnd,
  };

  switch (shape.type) {
    case 'pencil': {
      if (shape.isGradientWash && !shape.isEraser) {
        return (
          <Group
            {...commonInteraction}
            x={shape.x ?? 0}
            y={shape.y ?? 0}
            scaleX={shape.scaleX ?? 1}
            scaleY={shape.scaleY ?? 1}
            rotation={shape.rotation ?? 0}
            globalCompositeOperation="multiply"
          >
            {[2.1, 1.4, 0.8].map((mult, idx) => (
              <Line
                key={idx}
                points={shape.points}
                stroke={shape.stroke}
                strokeWidth={shape.strokeWidth * mult}
                opacity={opacity * (idx === 0 ? 0.22 : idx === 1 ? 0.35 : 0.5)}
                lineCap="round"
                lineJoin="round"
                tension={0.4}
              />
            ))}
          </Group>
        );
      }
      const poly = buildTaperedStrokePolygon(
        shape.points,
        shape.strokeWidth,
        shape.pressures,
      );
      return (
        <Line
          {...commonInteraction}
          points={poly}
          closed
          fill={shape.isEraser ? '#000000' : shape.stroke}
          opacity={shape.isEraser ? 1 : opacity}
          x={shape.x ?? 0}
          y={shape.y ?? 0}
          scaleX={shape.scaleX ?? 1}
          scaleY={shape.scaleY ?? 1}
          rotation={shape.rotation ?? 0}
          globalCompositeOperation={
            shape.isEraser
              ? 'destination-out'
              : shape.isMarker
                ? 'multiply'
                : 'source-over'
          }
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
        <Group
          {...commonInteraction}
          opacity={opacity}
          x={shape.x ?? 0}
          y={shape.y ?? 0}
          scaleX={shape.scaleX ?? 1}
          scaleY={shape.scaleY ?? 1}
          rotation={shape.rotation ?? 0}
        >
          {segs.map(([x1, y1, x2, y2], idx) => (
            <Line
              key={idx}
              points={[x1, y1, x2, y2]}
              stroke={shape.stroke}
              strokeWidth={Math.max(1.2, shape.strokeWidth * 0.28)}
              lineCap="round"
              hitStrokeWidth={12}
            />
          ))}
        </Group>
      );
    }
    case 'lightShadow':
      return (
        <Rect
          {...commonInteraction}
          draggable={false}
          x={0}
          y={0}
          width={shape.width}
          height={shape.height}
          opacity={opacity}
          globalCompositeOperation="multiply"
          fillLinearGradientStartPoint={{ x: shape.lightX, y: shape.lightY }}
          fillLinearGradientEndPoint={{ x: shape.targetX, y: shape.targetY }}
          fillLinearGradientColorStops={[
            0,
            'rgba(255,255,255,0)',
            0.55,
            'rgba(130,136,148,0.28)',
            1,
            'rgba(30,32,38,0.72)',
          ]}
        />
      );
    case 'shade':
      return (
        <Line
          {...commonInteraction}
          points={shape.points}
          closed
          fill={shape.fill}
          opacity={opacity}
          x={shape.x ?? 0}
          y={shape.y ?? 0}
          scaleX={shape.scaleX ?? 1}
          scaleY={shape.scaleY ?? 1}
          rotation={shape.rotation ?? 0}
          globalCompositeOperation={shape.isMultiply !== false ? 'multiply' : 'source-over'}
        />
      );
    case 'line':
      return (
        <Line
          {...commonInteraction}
          points={shape.points}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          opacity={opacity}
          lineCap="round"
          hitStrokeWidth={16}
          x={shape.x ?? 0}
          y={shape.y ?? 0}
          scaleX={shape.scaleX ?? 1}
          scaleY={shape.scaleY ?? 1}
          rotation={shape.rotation ?? 0}
        />
      );
    case 'arrow':
      return (
        <Arrow
          {...commonInteraction}
          points={shape.points}
          stroke={shape.stroke}
          fill={shape.stroke}
          strokeWidth={shape.strokeWidth}
          opacity={opacity}
          pointerLength={Math.max(12, shape.strokeWidth * 3.5)}
          pointerWidth={Math.max(10, shape.strokeWidth * 3)}
          lineCap="round"
          hitStrokeWidth={16}
          x={shape.x ?? 0}
          y={shape.y ?? 0}
          scaleX={shape.scaleX ?? 1}
          scaleY={shape.scaleY ?? 1}
          rotation={shape.rotation ?? 0}
        />
      );
    case 'cameraArrow': {
      const [x1, y1, x2, y2] = shape.points;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const wavyPts = shape.wavy ? buildWavyLinePoints(x1, y1, x2, y2) : null;
      const headStartX = wavyPts ? (wavyPts[wavyPts.length - 4] ?? x1) : x1;
      const headStartY = wavyPts ? (wavyPts[wavyPts.length - 3] ?? y1) : y1;
      return (
        <Group
          {...commonInteraction}
          opacity={opacity}
          x={shape.x ?? 0}
          y={shape.y ?? 0}
          scaleX={shape.scaleX ?? 1}
          scaleY={shape.scaleY ?? 1}
          rotation={shape.rotation ?? 0}
        >
          {wavyPts ? (
            <>
              {shape.doubleLine && (
                <Line
                  points={wavyPts}
                  stroke="#ffffff"
                  strokeWidth={shape.strokeWidth + 4}
                  lineCap="round"
                  lineJoin="round"
                  opacity={0.8}
                />
              )}
              <Line
                points={wavyPts}
                stroke={shape.stroke}
                strokeWidth={shape.strokeWidth}
                lineCap="round"
                lineJoin="round"
                hitStrokeWidth={20}
              />
              <Arrow
                points={[headStartX, headStartY, x2, y2]}
                stroke={shape.stroke}
                fill={shape.stroke}
                strokeWidth={shape.strokeWidth}
                pointerLength={Math.max(15, shape.strokeWidth * 4)}
                pointerWidth={Math.max(13, shape.strokeWidth * 3.5)}
              />
            </>
          ) : (
            <>
              {shape.doubleLine && (
                <Line
                  points={shape.points}
                  stroke="#ffffff"
                  strokeWidth={shape.strokeWidth + 4}
                  lineCap="round"
                  opacity={0.75}
                />
              )}
              <Arrow
                points={shape.points}
                stroke={shape.stroke}
                fill={shape.stroke}
                strokeWidth={shape.strokeWidth}
                dash={[14, 8]}
                pointerLength={Math.max(15, shape.strokeWidth * 4)}
                pointerWidth={Math.max(13, shape.strokeWidth * 3.5)}
                lineCap="round"
                hitStrokeWidth={20}
              />
            </>
          )}
          {shape.label && (
            <Label x={mx} y={my - 12} offsetX={shape.label.length * 4.5}>
              <Tag
                fill="#ffffff"
                stroke={shape.stroke}
                strokeWidth={2}
                cornerRadius={4}
              />
              <Text
                text={shape.label}
                fontSize={13}
                fontStyle="bold"
                fontFamily="Inter, sans-serif"
                fill={shape.stroke}
                padding={5}
              />
            </Label>
          )}
        </Group>
      );
    }
    case 'cameraBox': {
      const scx = shape.startX + shape.startWidth / 2;
      const scy = shape.startY + shape.startHeight / 2;
      const ecx = shape.endX + shape.endWidth / 2;
      const ecy = shape.endY + shape.endHeight / 2;
      return (
        <Group
          {...commonInteraction}
          opacity={opacity}
          scaleX={shape.scaleX ?? 1}
          scaleY={shape.scaleY ?? 1}
          rotation={shape.rotation ?? 0}
        >
          <Rect
            x={shape.startX}
            y={shape.startY}
            width={shape.startWidth}
            height={shape.startHeight}
            stroke={shape.stroke}
            strokeWidth={shape.strokeWidth}
            dash={[12, 8]}
          />
          <Rect
            x={shape.endX}
            y={shape.endY}
            width={shape.endWidth}
            height={shape.endHeight}
            stroke={shape.stroke}
            strokeWidth={shape.strokeWidth}
          />
          <Line
            points={[shape.startX, shape.startY, shape.endX, shape.endY]}
            stroke={shape.stroke}
            strokeWidth={2}
            dash={[6, 6]}
            opacity={0.55}
          />
          <Line
            points={[
              shape.startX + shape.startWidth,
              shape.startY,
              shape.endX + shape.endWidth,
              shape.endY,
            ]}
            stroke={shape.stroke}
            strokeWidth={2}
            dash={[6, 6]}
            opacity={0.55}
          />
          <Line
            points={[
              shape.startX,
              shape.startY + shape.startHeight,
              shape.endX,
              shape.endY + shape.endHeight,
            ]}
            stroke={shape.stroke}
            strokeWidth={2}
            dash={[6, 6]}
            opacity={0.55}
          />
          <Line
            points={[
              shape.startX + shape.startWidth,
              shape.startY + shape.startHeight,
              shape.endX + shape.endWidth,
              shape.endY + shape.endHeight,
            ]}
            stroke={shape.stroke}
            strokeWidth={2}
            dash={[6, 6]}
            opacity={0.55}
          />
          <Arrow
            points={[scx, scy, ecx, ecy]}
            stroke={shape.stroke}
            fill={shape.stroke}
            strokeWidth={shape.strokeWidth}
            pointerLength={14}
            pointerWidth={12}
          />
          {shape.label && (
            <Label x={shape.endX + 8} y={shape.endY + 8}>
              <Tag fill="#ffffff" stroke={shape.stroke} strokeWidth={2} cornerRadius={3} />
              <Text
                text={shape.label}
                fontSize={13}
                fontStyle="bold"
                fontFamily="Inter, sans-serif"
                fill={shape.stroke}
                padding={4}
              />
            </Label>
          )}
        </Group>
      );
    }
    case 'rectangle':
      return (
        <Rect
          {...commonInteraction}
          x={shape.x}
          y={shape.y}
          width={shape.width}
          height={shape.height}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          fill={shape.fill}
          opacity={opacity}
          scaleX={shape.scaleX ?? 1}
          scaleY={shape.scaleY ?? 1}
          rotation={shape.rotation ?? 0}
        />
      );
    case 'circle':
      return (
        <Circle
          {...commonInteraction}
          x={shape.x}
          y={shape.y}
          radius={shape.radius}
          stroke={shape.stroke}
          strokeWidth={shape.strokeWidth}
          fill={shape.fill}
          opacity={opacity}
          scaleX={shape.scaleX ?? 1}
          scaleY={shape.scaleY ?? 1}
          rotation={shape.rotation ?? 0}
        />
      );
    case 'text':
      return (
        <Text
          {...commonInteraction}
          x={shape.x}
          y={shape.y}
          text={shape.text}
          fontSize={shape.fontSize}
          fontFamily="Inter, sans-serif"
          fontStyle="bold"
          fill={shape.stroke}
          opacity={opacity}
          scaleX={shape.scaleX ?? 1}
          scaleY={shape.scaleY ?? 1}
          rotation={shape.rotation ?? 0}
        />
      );
    case 'asset': {
      const def = getAssetDefinition(shape.assetId);
      if (!def) return null;
      const sx = shape.width / def.viewBoxSize;
      const sy = shape.height / def.viewBoxSize;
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
        <Group
          {...commonInteraction}
          x={shape.x}
          y={shape.y}
          scaleX={(shape.scaleX ?? 1) * sx}
          scaleY={(shape.scaleY ?? 1) * sy}
          rotation={shape.rotation ?? 0}
          opacity={opacity}
        >
          {elements.map((el, idx) => (
            <Path
              key={idx}
              data={el.d}
              fill={el.fill && el.fill !== 'none' ? el.fill : undefined}
              stroke={el.stroke && el.stroke !== 'none' ? el.stroke : undefined}
              strokeWidth={el.strokeWidth ?? 1.2}
              opacity={el.opacity ?? 1}
              lineCap="round"
              lineJoin="round"
            />
          ))}
        </Group>
      );
    }
  }
}

