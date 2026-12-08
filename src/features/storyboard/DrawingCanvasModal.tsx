import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent,
} from 'react';
import {
  AlignJustify,
  ArrowUpRight,
  Brush,
  Circle as CircleIcon,
  Copy,
  Crosshair,
  Droplets,
  Eraser,
  Frame,
  Grid3x3,
  Hand,
  Highlighter,
  Layers as LayersIcon,
  Minus,
  MousePointer2,
  PaintBucket,
  Redo2,
  Scan,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Type,
  Undo2,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Layer, Stage, Transformer } from 'react-konva';
import type Konva from 'konva';
import type { AspectRatio, CameraMovement, Shot, ShotType } from '../../types';
import {
  DEFAULT_DRAWING_LAYERS,
  type CameraArrowPreset,
  type DrawingData,
  type DrawingGuides,
  type DrawingLayer,
  type DrawingLayerId,
  type DrawingShape,
  type DrawingTool,
} from '../../types/drawing';
import { getAssetDefinition, type StoryboardAssetDef } from '../../utils/assetLibrary';
import {
  createCameraArrowForPreset,
  createCameraMoveBox,
  suggestAnnotationsForMovement,
} from '../../utils/cameraAnnotations';
import {
  applyEnvironmentPresetToDrawing,
  type EnvironmentPresetId,
} from '../../utils/environmentPresets';
import { generateId } from '../../utils/id';
import { createEmptyDrawing } from '../../utils/projectHelpers';
import { generateRealisticComposition } from '../../utils/shotCompositions';
import { KonvaGuidesLayer } from './drawing/KonvaGuidesLayer';
import { KonvaShapeNode } from './drawing/KonvaShapeRenderer';
import { LayerAndAssetPanel } from './drawing/LayerAndAssetPanel';

interface DrawingCanvasModalProps {
  open: boolean;
  onClose: () => void;
  shotLabel: string;
  shotType: ShotType;
  shotMovement: CameraMovement;
  aspectRatio: AspectRatio;
  initialDrawing?: DrawingData;
  hasUploadedImage: boolean;
  previousShot: Shot | null;
  onCopyPreviousFrame: () => void;
  onSave: (drawing: DrawingData) => void;
}

const DEFAULT_INK_PALETTE = [
  { label: 'Ink Black', value: '#141416' },
  { label: 'Dark Charcoal', value: '#4b5563' },
  { label: 'Mid Gray', value: '#8a93a2' },
  { label: 'Light Wash Gray', value: '#cbd2dc' },
  { label: 'Director Red Accent', value: '#c83e2b' },
];

const CAMERA_PRESETS: CameraArrowPreset[] = [
  'Pan Left',
  'Pan Right',
  'Tilt Up',
  'Tilt Down',
  'Dolly In',
  'Dolly Out',
  'Tracking',
  'Handheld',
  'Crane Up',
  'Zoom In',
];

export default function DrawingCanvasModal({
  open,
  onClose,
  shotLabel,
  shotType,
  shotMovement,
  aspectRatio,
  initialDrawing,
  hasUploadedImage,
  previousShot,
  onCopyPreviousFrame,
  onSave,
}: DrawingCanvasModalProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);

  const isDrawingRef = useRef(false);
  const isPanningRef = useRef(false);
  const panStartRef = useRef<{ clientX: number; clientY: number; origX: number; origY: number } | null>(
    null,
  );
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastMoveTimeRef = useRef<number>(0);

  const baseDrawing = useMemo(() => {
    if (initialDrawing) {
      const cloned = structuredClone(initialDrawing);
      return {
        ...cloned,
        backgroundColor: cloned.backgroundColor || '#f7f5f0',
        layers:
          cloned.layers && cloned.layers.length > 0
            ? cloned.layers
            : DEFAULT_DRAWING_LAYERS.map((l) => ({ ...l })),
        guides: {
          ...createEmptyDrawing(aspectRatio).guides,
          ...cloned.guides,
        },
      };
    }
    return createEmptyDrawing(aspectRatio);
  }, [initialDrawing, aspectRatio]);

  const [shapes, setShapes] = useState<DrawingShape[]>(baseDrawing.shapes);
  const [layers, setLayers] = useState<DrawingLayer[]>(
    baseDrawing.layers ?? DEFAULT_DRAWING_LAYERS.map((l) => ({ ...l })),
  );
  const [activeLayerId, setActiveLayerId] = useState<DrawingLayerId>('characters');
  const [draftShape, setDraftShape] = useState<DrawingShape | null>(null);
  const [guides, setGuides] = useState<DrawingGuides>(baseDrawing.guides);
  const [tool, setTool] = useState<DrawingTool>('brush');
  const [cameraPreset, setCameraPreset] = useState<CameraArrowPreset>('Pan Right');
  const [strokeColor, setStrokeColor] = useState('#141416');
  const [brushSize, setBrushSize] = useState(6);
  const [opacity, setOpacity] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [onionSkin, setOnionSkin] = useState(false);

  const [past, setPast] = useState<DrawingShape[][]>([]);
  const [future, setFuture] = useState<DrawingShape[][]>([]);

  const [baseFitScale, setBaseFitScale] = useState(0.65);
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [spacePressed, setSpacePressed] = useState(false);

  const [pendingTextPos, setPendingTextPos] = useState<{ x: number; y: number } | null>(null);
  const [pendingTextValue, setPendingTextValue] = useState('');

  useEffect(() => {
    if (!open) return;
    setShapes(baseDrawing.shapes);
    setLayers(baseDrawing.layers ?? DEFAULT_DRAWING_LAYERS.map((l) => ({ ...l })));
    setDraftShape(null);
    setGuides(baseDrawing.guides);
    setSelectedId(null);
    setPast([]);
    setFuture([]);
    setZoomMultiplier(1);
    setPanOffset({ x: 0, y: 0 });
    setPendingTextPos(null);
    setPendingTextValue('');
  }, [open, baseDrawing]);

  useEffect(() => {
    if (!open) return;
    const updateSize = () => {
      const el = viewportRef.current;
      if (!el) return;
      const availW = Math.max(320, el.clientWidth - 32);
      const availH = Math.max(220, el.clientHeight - 32);
      setBaseFitScale(Math.min(availW / baseDrawing.width, availH / baseDrawing.height, 1));
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [open, baseDrawing.width, baseDrawing.height]);

  // Attach Konva Transformer when selectedId changes
  useEffect(() => {
    const tr = transformerRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;

    if (!selectedId || tool !== 'select') {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }

    const node = stage.findOne(`#${selectedId}`);
    if (node) {
      tr.nodes([node]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedId, tool, shapes]);

  // Spacebar pan + Delete selected + Escape shortcuts
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(true);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        setPast((p) => [...p.slice(-39), shapes]);
        setFuture([]);
        setShapes((prev) => prev.filter((s) => s.id !== selectedId));
        setSelectedId(null);
      } else if (e.key === 'Escape') {
        if (pendingTextPos) {
          setPendingTextPos(null);
          return;
        }
        if (selectedId) {
          setSelectedId(null);
          return;
        }
        e.stopPropagation();
        onClose();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (future.length > 0) {
            const nxt = future[0]!;
            setFuture((f) => f.slice(1));
            setPast((p) => [...p, shapes]);
            setShapes(nxt);
          }
        } else if (past.length > 0) {
          const prv = past[past.length - 1]!;
          setPast((p) => p.slice(0, -1));
          setFuture((f) => [shapes, ...f]);
          setShapes(prv);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [open, onClose, pendingTextPos, selectedId, shapes, past, future]);

  if (!open) return null;

  const effectiveScale = baseFitScale * zoomMultiplier;
  const stagePixelWidth = Math.round(baseDrawing.width * effectiveScale);
  const stagePixelHeight = Math.round(baseDrawing.height * effectiveScale);

  const pushShapes = (nextShapes: DrawingShape[]) => {
    setPast((prev) => [...prev.slice(-39), shapes]);
    setFuture([]);
    setShapes(nextShapes);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    if (!prev) return;
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [shapes, ...f]);
    setShapes(prev);
    setSelectedId(null);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    if (!next) return;
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, shapes]);
    setShapes(next);
    setSelectedId(null);
  };

  const handleClear = () => {
    if (shapes.length === 0) return;
    pushShapes([]);
    setSelectedId(null);
  };

  const handleSelectTool = (nextTool: DrawingTool) => {
    setTool(nextTool);
    if (nextTool !== 'select') {
      setSelectedId(null);
    }
    if (nextTool === 'marker') {
      setOpacity((prev) => (prev > 0.6 ? 0.35 : prev));
      setBrushSize((prev) => (prev < 14 ? 22 : prev));
      if (strokeColor === '#141416') setStrokeColor('#8a93a2');
    } else if (nextTool === 'gradientBrush') {
      setOpacity((prev) => (prev > 0.65 ? 0.45 : prev));
      setBrushSize((prev) => (prev < 12 ? 20 : prev));
      if (strokeColor === '#141416') setStrokeColor('#4b5563');
    } else if (nextTool === 'lightShadow') {
      setActiveLayerId('background');
    } else if (nextTool === 'brush' || nextTool === 'hatch') {
      if (opacity < 0.5) setOpacity(1);
    } else if (nextTool === 'cameraArrow' || nextTool === 'cameraBox') {
      setActiveLayerId('annotations');
    }
  };

  const getVirtualPointerFromClient = (
    clientX: number,
    clientY: number,
  ): { x: number; y: number } | null => {
    const stageEl = stageRef.current?.container();
    if (!stageEl) return null;
    const rect = stageEl.getBoundingClientRect();
    return {
      x: Math.round((clientX - rect.left) / effectiveScale),
      y: Math.round((clientY - rect.top) / effectiveScale),
    };
  };

  const computePressure = (e: ReactPointerEvent<HTMLDivElement>, prevPt?: { x: number; y: number }): number => {
    if (e.pointerType === 'pen' && e.pressure > 0 && e.pressure !== 0.5) {
      return Math.max(0.15, Math.min(1, e.pressure));
    }
    // Simulated velocity-based taper for mouse/touch
    if (!prevPt) return 0.55;
    const dt = Math.max(1, performance.now() - lastMoveTimeRef.current);
    const rect = stageRef.current?.container().getBoundingClientRect();
    if (!rect) return 0.65;
    const curX = (e.clientX - rect.left) / effectiveScale;
    const curY = (e.clientY - rect.top) / effectiveScale;
    const speed = Math.hypot(curX - prevPt.x, curY - prevPt.y) / dt;
    return Math.max(0.28, Math.min(0.95, 0.9 - speed * 0.16));
  };

  const targetLayerForTool = (): DrawingLayerId => {
    if (tool === 'cameraArrow' || tool === 'cameraBox') return 'annotations';
    return activeLayerId;
  };

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (spacePressed || tool === 'pan' || e.button === 1) {
      isPanningRef.current = true;
      panStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        origX: panOffset.x,
        origY: panOffset.y,
      };
      return;
    }

    if (tool === 'select') {
      return;
    }

    const pt = getVirtualPointerFromClient(e.clientX, e.clientY);
    if (!pt) return;

    if (tool === 'text') {
      setPendingTextPos(pt);
      setPendingTextValue('');
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    startPointRef.current = pt;
    lastMoveTimeRef.current = performance.now();
    const layerId = targetLayerForTool();

    if (tool === 'brush' || tool === 'marker' || tool === 'gradientBrush' || tool === 'eraser') {
      const pressure = computePressure(e);
      setDraftShape({
        id: generateId(),
        type: 'pencil',
        layerId,
        points: [pt.x, pt.y],
        pressures: [pressure],
        stroke: strokeColor,
        strokeWidth: tool === 'eraser' ? Math.max(16, brushSize * 2) : brushSize,
        opacity:
          tool === 'marker'
            ? Math.min(opacity, 0.55)
            : tool === 'gradientBrush'
              ? Math.min(opacity, 0.6)
              : opacity,
        isEraser: tool === 'eraser',
        isMarker: tool === 'marker',
        isGradientWash: tool === 'gradientBrush',
        smoothed: true,
      });
    } else if (tool === 'hatch') {
      setDraftShape({
        id: generateId(),
        type: 'hatch',
        layerId,
        points: [pt.x, pt.y],
        stroke: strokeColor,
        strokeWidth: brushSize,
        spacing: Math.max(8, Math.round(brushSize * 1.1)),
        hatchAngleDeg: -45,
        opacity,
      });
    } else if (tool === 'lightShadow') {
      setDraftShape({
        id: generateId(),
        type: 'lightShadow',
        layerId: 'background',
        lightX: pt.x,
        lightY: pt.y,
        targetX: baseDrawing.width - pt.x,
        targetY: baseDrawing.height - pt.y,
        width: baseDrawing.width,
        height: baseDrawing.height,
        stroke: strokeColor,
        strokeWidth: 0,
        opacity: Math.min(opacity, 0.85),
      });
    } else if (tool === 'fill') {
      setDraftShape({
        id: generateId(),
        type: 'shade',
        layerId,
        points: [pt.x, pt.y],
        fill: strokeColor,
        stroke: strokeColor,
        strokeWidth: 0,
        opacity: Math.min(opacity, 0.75),
        isMultiply: true,
      });
    } else if (tool === 'line') {
      setDraftShape({
        id: generateId(),
        type: 'line',
        layerId,
        points: [pt.x, pt.y, pt.x, pt.y],
        stroke: strokeColor,
        strokeWidth: brushSize,
        opacity,
      });
    } else if (tool === 'arrow') {
      setDraftShape({
        id: generateId(),
        type: 'arrow',
        layerId,
        points: [pt.x, pt.y, pt.x, pt.y],
        stroke: strokeColor,
        strokeWidth: brushSize,
        opacity,
      });
    } else if (tool === 'cameraArrow') {
      setDraftShape({
        id: generateId(),
        type: 'cameraArrow',
        layerId: 'annotations',
        points: [pt.x, pt.y, pt.x, pt.y],
        preset: cameraPreset,
        label: cameraPreset.toUpperCase(),
        doubleLine: true,
        wavy: cameraPreset === 'Handheld',
        stroke: strokeColor === '#141416' ? '#c83e2b' : strokeColor,
        strokeWidth: Math.max(4, brushSize),
        opacity: 0.92,
      });
    } else if (tool === 'cameraBox') {
      setDraftShape({
        id: generateId(),
        type: 'cameraBox',
        layerId: 'annotations',
        startX: pt.x,
        startY: pt.y,
        startWidth: 0,
        startHeight: 0,
        endX: pt.x,
        endY: pt.y,
        endWidth: 0,
        endHeight: 0,
        label: 'CAMERA MOVE',
        stroke: strokeColor === '#141416' ? '#c83e2b' : strokeColor,
        strokeWidth: 4,
        opacity: 0.92,
      });
    } else if (tool === 'rectangle') {
      setDraftShape({
        id: generateId(),
        type: 'rectangle',
        layerId,
        x: pt.x,
        y: pt.y,
        width: 0,
        height: 0,
        stroke: strokeColor,
        strokeWidth: brushSize,
        opacity,
      });
    } else if (tool === 'circle') {
      setDraftShape({
        id: generateId(),
        type: 'circle',
        layerId,
        x: pt.x,
        y: pt.y,
        radius: 0,
        stroke: strokeColor,
        strokeWidth: brushSize,
        opacity,
      });
    }
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isPanningRef.current && panStartRef.current) {
      setPanOffset({
        x: panStartRef.current.origX + (e.clientX - panStartRef.current.clientX),
        y: panStartRef.current.origY + (e.clientY - panStartRef.current.clientY),
      });
      return;
    }

    if (!isDrawingRef.current || !draftShape || !startPointRef.current) return;
    const pt = getVirtualPointerFromClient(e.clientX, e.clientY);
    if (!pt) return;
    const start = startPointRef.current;

    if (draftShape.type === 'pencil') {
      const lastX = draftShape.points[draftShape.points.length - 2] ?? pt.x;
      const lastY = draftShape.points[draftShape.points.length - 1] ?? pt.y;
      if (Math.hypot(pt.x - lastX, pt.y - lastY) < 2.5) return;
      const pressure = computePressure(e, { x: lastX, y: lastY });
      lastMoveTimeRef.current = performance.now();
      setDraftShape({
        ...draftShape,
        points: [...draftShape.points, pt.x, pt.y],
        pressures: [...(draftShape.pressures ?? []), pressure],
      });
    } else if (draftShape.type === 'hatch') {
      const lastX = draftShape.points[draftShape.points.length - 2] ?? pt.x;
      const lastY = draftShape.points[draftShape.points.length - 1] ?? pt.y;
      if (Math.hypot(pt.x - lastX, pt.y - lastY) < 4) return;
      setDraftShape({
        ...draftShape,
        points: [...draftShape.points, pt.x, pt.y],
      });
    } else if (draftShape.type === 'lightShadow') {
      setDraftShape({
        ...draftShape,
        targetX: pt.x,
        targetY: pt.y,
      });
    } else if (draftShape.type === 'shade') {
      const lastX = draftShape.points[draftShape.points.length - 2] ?? pt.x;
      const lastY = draftShape.points[draftShape.points.length - 1] ?? pt.y;
      if (Math.hypot(pt.x - lastX, pt.y - lastY) < 4) return;
      setDraftShape({
        ...draftShape,
        points: [...draftShape.points, pt.x, pt.y],
      });
    } else if (
      draftShape.type === 'line' ||
      draftShape.type === 'arrow' ||
      draftShape.type === 'cameraArrow'
    ) {
      setDraftShape({
        ...draftShape,
        points: [start.x, start.y, pt.x, pt.y],
      });
    } else if (draftShape.type === 'cameraBox') {
      const sx = Math.min(start.x, pt.x);
      const sy = Math.min(start.y, pt.y);
      const sw = Math.abs(pt.x - start.x);
      const sh = Math.abs(pt.y - start.y);
      setDraftShape({
        ...draftShape,
        startX: sx,
        startY: sy,
        startWidth: sw,
        startHeight: sh,
        endX: Math.round(sx + sw * 0.25),
        endY: Math.round(sy + sh * 0.25),
        endWidth: Math.round(sw * 0.5),
        endHeight: Math.round(sh * 0.5),
      });
    } else if (draftShape.type === 'rectangle') {
      setDraftShape({
        ...draftShape,
        x: Math.min(start.x, pt.x),
        y: Math.min(start.y, pt.y),
        width: Math.abs(pt.x - start.x),
        height: Math.abs(pt.y - start.y),
      });
    } else if (draftShape.type === 'circle') {
      setDraftShape({
        ...draftShape,
        radius: Math.round(Math.hypot(pt.x - start.x, pt.y - start.y)),
      });
    }
  };

  const handleStagePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      panStartRef.current = null;
      return;
    }

    if (!isDrawingRef.current || !draftShape) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    isDrawingRef.current = false;
    startPointRef.current = null;

    let valid = true;
    if (draftShape.type === 'rectangle' && draftShape.width < 3 && draftShape.height < 3) {
      valid = false;
    } else if (draftShape.type === 'cameraBox' && draftShape.startWidth < 12) {
      // Quick click inserts default camera move box
      pushShapes([
        ...shapes,
        createCameraMoveBox(
          baseDrawing.width,
          baseDrawing.height,
          'in',
          strokeColor === '#141416' ? '#c83e2b' : strokeColor,
        ),
      ]);
      setDraftShape(null);
      return;
    } else if (draftShape.type === 'circle' && draftShape.radius < 3) {
      valid = false;
    } else if (draftShape.type === 'shade' && draftShape.points.length < 6) {
      valid = false;
    }

    if (valid) {
      pushShapes([...shapes, draftShape]);
    }
    setDraftShape(null);
  };

  const handleWheelZoom = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.9;
    setZoomMultiplier((prev) => Math.max(0.35, Math.min(4, Number((prev * factor).toFixed(2)))));
  };

  const handleDropAsset = (e: DragEvent<HTMLDivElement>) => {
    const assetId = e.dataTransfer.getData('application/x-storyboard-asset');
    if (!assetId) return;
    e.preventDefault();
    const def = getAssetDefinition(assetId);
    if (!def) return;
    const pt = getVirtualPointerFromClient(e.clientX, e.clientY) ?? {
      x: Math.round(baseDrawing.width / 2),
      y: Math.round(baseDrawing.height / 2),
    };
    insertAssetAt(def, pt.x - def.defaultWidth / 2, pt.y - def.defaultHeight / 2);
  };

  const insertAssetAt = (def: StoryboardAssetDef, x?: number, y?: number) => {
    const px = x ?? Math.round((baseDrawing.width - def.defaultWidth) / 2);
    const py = y ?? Math.round((baseDrawing.height - def.defaultHeight) / 2);
    const newAsset: DrawingShape = {
      id: generateId(),
      type: 'asset',
      layerId: def.defaultLayer,
      assetId: def.id,
      x: px,
      y: py,
      width: def.defaultWidth,
      height: def.defaultHeight,
      fill: strokeColor,
      stroke: strokeColor,
      strokeWidth: 2,
      opacity,
    };
    pushShapes([...shapes, newAsset]);
    setTool('select');
    setSelectedId(newAsset.id);
  };

  const handleFillShape = (shapeId: string) => {
    const next = shapes.map((s) => {
      if (s.id !== shapeId) return s;
      if (s.type === 'rectangle' || s.type === 'circle' || s.type === 'asset') {
        return { ...s, fill: strokeColor, opacity };
      }
      return s;
    });
    pushShapes(next);
  };

  const handleUpdateShape = (id: string, patch: Partial<DrawingShape>) => {
    const next = shapes.map((s) => (s.id === id ? ({ ...s, ...patch } as DrawingShape) : s));
    pushShapes(next);
  };

  const handleFlipSelected = (axis: 'x' | 'y') => {
    if (!selectedId) return;
    const next = shapes.map((s) => {
      if (s.id !== selectedId) return s;
      if (axis === 'x') {
        const cur = s.scaleX ?? 1;
        const offsetX =
          s.type === 'asset' || s.type === 'rectangle'
            ? (cur > 0 ? s.width : -s.width)
            : 0;
        return {
          ...s,
          x: (s.x ?? 0) + offsetX,
          scaleX: -cur,
        };
      }
      const curY = s.scaleY ?? 1;
      const offsetY =
        s.type === 'asset' || s.type === 'rectangle'
          ? (curY > 0 ? s.height : -s.height)
          : 0;
      return {
        ...s,
        y: (s.y ?? 0) + offsetY,
        scaleY: -curY,
      };
    });
    pushShapes(next);
  };

  const handleSuggestMovement = () => {
    const suggested = suggestAnnotationsForMovement(
      shotMovement,
      baseDrawing.width,
      baseDrawing.height,
    );
    if (suggested.length === 0) return;
    pushShapes([...shapes, ...suggested]);
    setActiveLayerId('annotations');
    setTool('select');
    setSelectedId(suggested[0]?.id ?? null);
  };

  const handleInsertCameraPreset = (preset: CameraArrowPreset) => {
    setCameraPreset(preset);
    const arrow = createCameraArrowForPreset(
      preset,
      baseDrawing.width,
      baseDrawing.height,
      strokeColor === '#141416' ? '#c83e2b' : strokeColor,
    );
    pushShapes([...shapes, arrow]);
    setActiveLayerId('annotations');
    setTool('select');
    setSelectedId(arrow.id);
  };

  const commitText = () => {
    if (!pendingTextPos) return;
    const text = pendingTextValue.trim();
    if (text) {
      pushShapes([
        ...shapes,
        {
          id: generateId(),
          type: 'text',
          layerId: activeLayerId,
          x: pendingTextPos.x,
          y: pendingTextPos.y,
          text,
          fontSize: 30,
          stroke: strokeColor,
          strokeWidth: 1,
          opacity,
        },
      ]);
    }
    setPendingTextPos(null);
    setPendingTextValue('');
  };

  const handleSave = () => {
    onSave({
      width: baseDrawing.width,
      height: baseDrawing.height,
      backgroundColor: baseDrawing.backgroundColor || '#f7f5f0',
      layers,
      shapes,
      guides,
    });
    onClose();
  };

  const allRenderShapes = draftShape ? [...shapes, draftShape] : shapes;
  const selectedShape = shapes.find((s) => s.id === selectedId) ?? null;

  const toolButtons: Array<{ id: DrawingTool; label: string; icon: typeof Brush }> = [
    { id: 'select', label: 'Select / Transform', icon: MousePointer2 },
    { id: 'pan', label: 'Pan (Space)', icon: Hand },
    { id: 'brush', label: 'Ink Brush', icon: Brush },
    { id: 'marker', label: 'Marker Shade', icon: Highlighter },
    { id: 'hatch', label: 'Hatching Brush', icon: AlignJustify },
    { id: 'gradientBrush', label: 'Gray-Gradient Brush', icon: Droplets },
    { id: 'lightShadow', label: 'Light-Direction Shadow', icon: Sun },
    { id: 'fill', label: 'Fill / Shade', icon: PaintBucket },
    { id: 'line', label: 'Line', icon: Minus },
    { id: 'rectangle', label: 'Rectangle', icon: Square },
    { id: 'circle', label: 'Circle', icon: CircleIcon },
    { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'eraser', label: 'Eraser', icon: Eraser },
    { id: 'cameraArrow', label: 'Cam Arrow', icon: Video },
    { id: 'cameraBox', label: 'Cam Move Box', icon: Scan },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Sketch Frame ${shotLabel}`}
      className="fixed inset-0 z-50 bg-[#0b0c0f] flex flex-col no-print"
    >
      {/* Top Header */}
      <div className="px-3 py-2 bg-[#121318] border-b border-[#222530] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-mono font-semibold text-[#d4a259]">
            {shotLabel}
          </span>
          <span className="text-xs text-[#9ca3af] hidden sm:inline">
            Storyboard Canvas
          </span>
          {hasUploadedImage && (
            <span className="text-[11px] text-[#d4a259] bg-[#d4a259]/10 border border-[#d4a259]/30 px-2 py-0.5 rounded">
              Saving sketch replaces photo
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {previousShot && (
            <>
              <button
                type="button"
                onClick={() => setOnionSkin((v) => !v)}
                aria-pressed={onionSkin}
                title="Show faint previous frame behind drawing"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border ${
                  onionSkin
                    ? 'bg-[#222631] border-[#d4a259]/70 text-[#d4a259]'
                    : 'bg-[#171920] border-[#262a36] text-[#cbd5e1]'
                }`}
              >
                <LayersIcon className="w-3.5 h-3.5" />
                Onion Skin
              </button>
              <button
                type="button"
                onClick={() => {
                  onCopyPreviousFrame();
                  onClose();
                }}
                title="Copy previous shot frame for continuity"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-[#171920] hover:bg-[#222631] border border-[#262a36] text-[#cbd5e1] rounded"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Prev
              </button>
            </>
          )}

          <div className="flex items-center gap-1 bg-[#161820] border border-[#262a36] rounded px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => setZoomMultiplier((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
              aria-label="Zoom out canvas"
              className="p-0.5 text-[#9ca3af] hover:text-[#ededf0]"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoomMultiplier(1);
                setPanOffset({ x: 0, y: 0 });
              }}
              title="Reset zoom and pan"
              className="text-[10px] font-mono text-[#cbd5e1] px-1"
            >
              {Math.round(zoomMultiplier * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoomMultiplier((z) => Math.min(4, Number((z + 0.15).toFixed(2))))}
              aria-label="Zoom in canvas"
              className="p-0.5 text-[#9ca3af] hover:text-[#ededf0]"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            title="Undo (Ctrl/Cmd+Z)"
            aria-label="Undo stroke"
            className="p-1.5 text-[#cbd5e1] disabled:opacity-35 bg-[#171920] hover:bg-[#222631] border border-[#262a36] rounded"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            title="Redo (Ctrl/Cmd+Shift+Z)"
            aria-label="Redo stroke"
            className="p-1.5 text-[#cbd5e1] disabled:opacity-35 bg-[#171920] hover:bg-[#222631] border border-[#262a36] rounded"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={shapes.length === 0}
            title="Clear frame"
            aria-label="Clear canvas"
            className="p-1.5 text-red-300 disabled:opacity-35 bg-[#171920] hover:bg-red-950/60 border border-[#262a36] rounded"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#1a1d25] hover:bg-[#242834] border border-[#2d313d] rounded"
          >
            <X className="w-3.5 h-3.5" />
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded"
          >
            Save Frame
          </button>
        </div>
      </div>

      {/* Sub-toolbar: Ink Palette, Brush Size, Opacity, Guides, Camera Annotations */}
      <div className="px-3 py-1.5 bg-[#15171e] border-b border-[#222530] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Palette: Black, 3 Grays, Accent + Color Picker */}
          <div className="flex items-center gap-1.5" aria-label="Ink palette">
            {DEFAULT_INK_PALETTE.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.label}
                aria-label={c.label}
                onClick={() => setStrokeColor(c.value)}
                style={{ backgroundColor: c.value }}
                className={`w-5 h-5 rounded-full border-2 transition-transform ${
                  strokeColor.toLowerCase() === c.value.toLowerCase()
                    ? 'border-[#d4a259] scale-110'
                    : 'border-[#333846]'
                }`}
              />
            ))}
            <label
              title="Custom color picker"
              className="w-5 h-5 rounded-full border border-[#3a4050] overflow-hidden cursor-pointer flex items-center justify-center bg-[#1e212a]"
            >
              <input
                type="color"
                value={strokeColor}
                onChange={(e) => setStrokeColor(e.target.value)}
                aria-label="Custom color picker"
                className="w-7 h-7 cursor-pointer opacity-90 border-0 p-0 bg-transparent"
              />
            </label>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#9ca3af]">
            <span>Size</span>
            <input
              type="range"
              min={1}
              max={42}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              aria-label="Brush size"
              className="w-20 accent-[#d4a259]"
            />
            <span className="font-mono w-6 text-[#ededf0]">{brushSize}</span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-[#9ca3af]">
            <span>Opacity</span>
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round(opacity * 100)}
              onChange={(e) => setOpacity(Number(e.target.value) / 100)}
              aria-label="Brush opacity"
              className="w-16 accent-[#d4a259]"
            />
            <span className="font-mono w-8 text-[#ededf0]">{Math.round(opacity * 100)}%</span>
          </div>
        </div>

        {/* Camera Annotations Bar */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <select
            value={cameraPreset}
            onChange={(e) => handleInsertCameraPreset(e.target.value as CameraArrowPreset)}
            aria-label="Insert camera movement arrow preset"
            className="px-2 py-1 text-[11px] bg-[#0e1014] border border-[#2a2e3a] rounded text-[#cbd5e1]"
          >
            {CAMERA_PRESETS.map((p) => (
              <option key={p} value={p}>
                Arrow: {p}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              const box = createCameraMoveBox(baseDrawing.width, baseDrawing.height, 'in');
              pushShapes([...shapes, box]);
              setActiveLayerId('annotations');
              setTool('select');
              setSelectedId(box.id);
            }}
            title="Insert start-to-end camera move frame box"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-[#1a1d25] hover:bg-[#242834] border border-[#2a2e3a] text-[#cbd5e1] rounded"
          >
            <Scan className="w-3 h-3 text-[#c83e2b]" />
            Move Box
          </button>

          {shotMovement !== 'Static' && (
            <button
              type="button"
              onClick={handleSuggestMovement}
              title={`Auto-suggest annotation for ${shotMovement}`}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-[#d4a259]/15 hover:bg-[#d4a259]/25 border border-[#d4a259]/50 text-[#d4a259] rounded"
            >
              <Sparkles className="w-3 h-3" />
              Suggest: {shotMovement}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const generated = generateRealisticComposition(shotType, aspectRatio, shotMovement);
              pushShapes([...shapes, ...generated.shapes]);
              setTool('select');
            }}
            title={`Insert realistic B&W ${shotType} template sketch`}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] bg-[#1a1d25] hover:bg-[#242834] border border-[#2a2e3a] text-[#ededf0] rounded"
          >
            <Sparkles className="w-3 h-3 text-[#d4a259]" />
            Template Sketch
          </button>
        </div>

        {/* Composition & Perspective Guides */}
        <div className="flex items-center gap-1 flex-wrap">
          {(
            [
              { key: 'thirds', label: '3rds', icon: Grid3x3 },
              { key: 'horizon', label: 'Horizon', icon: Minus },
              { key: 'vanishingPoint', label: 'VP', icon: Crosshair },
              { key: 'center', label: 'Center', icon: Crosshair },
              { key: 'safeArea', label: 'Safe', icon: Frame },
              { key: 'grid', label: 'Grid', icon: Grid3x3 },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setGuides((g) => ({ ...g, [key]: !g[key] }))}
              aria-pressed={guides[key]}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] rounded border ${
                guides[key]
                  ? 'bg-[#222631] border-[#d4a259]/60 text-[#d4a259]'
                  : 'bg-[#171920] border-[#262a35] text-[#8f96a3]'
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Editor Body: Left Tool Rail + Center Pan/Zoom Stage + Right Layers/Assets */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Compact Tool Dock */}
        <div
          aria-label="Drawing tools"
          className="w-12 shrink-0 bg-[#121318] border-r border-[#222530] py-2 flex flex-col items-center gap-1 overflow-y-auto"
        >
          {toolButtons.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectTool(id)}
              title={label}
              aria-label={label}
              aria-pressed={tool === id}
              className={`w-9 h-9 flex items-center justify-center rounded border transition-colors ${
                tool === id
                  ? 'bg-[#d4a259] text-[#0a0a0c] border-[#d4a259]'
                  : 'bg-[#171920] text-[#cbd5e1] border-[#242834] hover:bg-[#222631]'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}
        </div>

        {/* Center Pan/Zoom Viewport */}
        <div
          ref={viewportRef}
          onWheel={handleWheelZoom}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropAsset}
          className="flex-1 relative overflow-hidden bg-[#0a0b0e] flex items-center justify-center select-none"
        >
          <div
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            style={{
              width: stagePixelWidth,
              height: stagePixelHeight,
              transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
              touchAction: 'none',
              cursor:
                spacePressed || tool === 'pan'
                  ? 'grab'
                  : tool === 'select'
                    ? 'default'
                    : tool === 'text'
                      ? 'text'
                      : 'crosshair',
            }}
            className="relative border-2 border-black shadow-[0_20px_60px_rgba(0,0,0,0.75)] rounded-[2px] overflow-hidden"
          >
            <Stage
              ref={stageRef}
              width={stagePixelWidth}
              height={stagePixelHeight}
              scaleX={effectiveScale}
              scaleY={effectiveScale}
              onMouseDown={(e) => {
                if (tool === 'select' && e.target === e.target.getStage()) {
                  setSelectedId(null);
                }
              }}
            >
              <KonvaGuidesLayer
                width={baseDrawing.width}
                height={baseDrawing.height}
                backgroundColor={baseDrawing.backgroundColor || '#f7f5f0'}
                guides={guides}
                onionSkinEnabled={onionSkin}
                previousShot={previousShot}
              />

              {layers.map((layer) => {
                if (!layer.visible) return null;
                const layerShapes = allRenderShapes.filter(
                  (sh) => (sh.layerId ?? 'characters') === layer.id,
                );
                return (
                  <Layer key={layer.id}>
                    {layerShapes.map((shape) => (
                      <KonvaShapeNode
                        key={shape.id}
                        shape={shape}
                        isSelectTool={tool === 'select'}
                        isFillTool={tool === 'fill'}
                        onSelect={(id) => setSelectedId(id)}
                        onFillShape={handleFillShape}
                        onChange={handleUpdateShape}
                      />
                    ))}
                  </Layer>
                );
              })}

              <Layer>
                <Transformer
                  ref={transformerRef}
                  rotateEnabled
                  borderStroke="#d4a259"
                  anchorStroke="#d4a259"
                  anchorFill="#ffffff"
                  anchorSize={8}
                />
              </Layer>
            </Stage>

            {pendingTextPos && (
              <div
                style={{
                  left: Math.min(stagePixelWidth - 210, Math.max(8, pendingTextPos.x * effectiveScale)),
                  top: Math.min(stagePixelHeight - 44, Math.max(8, pendingTextPos.y * effectiveScale)),
                }}
                className="absolute z-10 flex items-center gap-1 bg-[#121318] border border-[#d4a259] rounded p-1 shadow-xl"
              >
                <input
                  type="text"
                  autoFocus
                  value={pendingTextValue}
                  onChange={(e) => setPendingTextValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitText();
                    if (e.key === 'Escape') {
                      setPendingTextPos(null);
                      setPendingTextValue('');
                    }
                  }}
                  placeholder="Annotation text…"
                  className="w-36 px-2 py-0.5 text-xs bg-[#0a0b0e] text-[#ededf0] rounded focus:outline-none"
                />
                <button
                  type="button"
                  onClick={commitText}
                  className="px-2 py-0.5 text-[11px] font-semibold bg-[#d4a259] text-[#0a0a0c] rounded"
                >
                  Add
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Layers & Asset Library */}
        <LayerAndAssetPanel
          layers={layers}
          activeLayerId={activeLayerId}
          onSelectLayer={setActiveLayerId}
          onToggleLayerVisibility={(id) =>
            setLayers((prev) =>
              prev.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
            )
          }
          onMoveLayer={(id, dir) => {
            setLayers((prev) => {
              const idx = prev.findIndex((l) => l.id === id);
              if (idx === -1) return prev;
              const target = dir === 'up' ? idx + 1 : idx - 1;
              if (target < 0 || target >= prev.length) return prev;
              const next = [...prev];
              const [item] = next.splice(idx, 1);
              if (item) next.splice(target, 0, item);
              return next;
            });
          }}
          selectedShape={selectedShape}
          onFlipSelected={handleFlipSelected}
          onDeleteSelected={() => {
            if (!selectedId) return;
            pushShapes(shapes.filter((s) => s.id !== selectedId));
            setSelectedId(null);
          }}
          onAssignSelectedLayer={(layerId) => {
            if (!selectedId) return;
            handleUpdateShape(selectedId, { layerId });
          }}
          onInsertAsset={(def) => insertAssetAt(def)}
          onApplyEnvironment={(presetId: EnvironmentPresetId) => {
            const updated = applyEnvironmentPresetToDrawing(presetId, {
              width: baseDrawing.width,
              height: baseDrawing.height,
              backgroundColor: baseDrawing.backgroundColor,
              layers,
              shapes,
              guides,
            });
            pushShapes(updated.shapes);
            setGuides(updated.guides);
          }}
        />
      </div>
    </div>
  );
}
