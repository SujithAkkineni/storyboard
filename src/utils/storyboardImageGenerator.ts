import type {
  AspectRatio,
  CameraAngle,
  CameraMovement,
  Project,
  Scene,
  Shot,
  ShotType,
} from '../types';
import { getAssetDefinition } from './assetLibrary';
import { createCameraArrowForPreset, createCameraMoveBox } from './cameraAnnotations';
import { getAspectRatioNumber } from './projectHelpers';
import { buildWavyLinePoints } from './strokeGeometry';

export type StoryboardRenderStyle = 'charcoal-wash' | 'noir-ink' | 'rough-pencil';
export type GeneratorEnvironment = 'auto-alley' | 'corridor' | 'room' | 'street' | 'minimal';
export type LightDirection = 'top-left' | 'top-right' | 'backlight' | 'overhead' | 'underlit';
export type ForegroundFrameType = 'none' | 'ots-silhouette' | 'doorframe' | 'window-mullion';

export interface ShotImageGenConfig {
  aspectRatio: AspectRatio;
  shotType: ShotType;
  angle: CameraAngle;
  lensMm: number;
  movement: CameraMovement;
  style: StoryboardRenderStyle;
  environment: GeneratorEnvironment;
  timeOfDay: 'night' | 'dusk' | 'day';
  lightDirection: LightDirection;
  foreground: ForegroundFrameType;
  poseAssetId: string;
  hazeAmount: number; // 0..1
  rainAmount: number; // 0..1
  grainAmount: number; // 0..1
  showCameraOverlay: boolean;
  captionLabel?: string;
}

export function parseLensFocalLength(lens: string): number {
  const m = /(\d+(?:\.\d+)?)/.exec(lens);
  const val = m?.[1] ? Number.parseFloat(m[1]) : 35;
  return Number.isFinite(val) ? Math.max(16, Math.min(200, val)) : 35;
}

function detectEnvironment(scene: Scene, shot: Shot): GeneratorEnvironment {
  const text = `${scene.heading} ${scene.location} ${scene.description} ${shot.action}`.toLowerCase();
  if (/(alley|phone booth|puddle|backlot|brick)/.test(text)) return 'auto-alley';
  if (/(corridor|hallway|stair|elevator|door)/.test(text)) return 'corridor';
  if (/(street|road|car|sedan|traffic|city|avenue|crosswalk)/.test(text)) return 'street';
  if (/(room|dispatch|office|desk|console|apartment|kitchen|bedroom|studio|int)/.test(text)) {
    return 'room';
  }
  return scene.intExt === 'EXT' ? 'street' : 'room';
}

function detectTimeOfDay(scene: Scene, shot: Shot): 'night' | 'dusk' | 'day' {
  const text = `${scene.timeOfDay} ${scene.description} ${shot.action}`.toLowerCase();
  if (/(night|midnight|dark|blackout|moon|lamp|neon|flashlight)/.test(text)) return 'night';
  if (/(dusk|dawn|sunset|twilight|evening)/.test(text)) return 'dusk';
  return 'day';
}

function detectPoseAsset(shot: Shot): string {
  const text = `${shot.action} ${shot.dialogue} ${shot.notes}`.toLowerCase();
  switch (shot.shotType) {
    case 'Extreme Close-Up':
      return 'human-ecu-eyes';
    case 'Close-Up':
    case 'Medium Close-Up':
      if (/(phone|receiver|call)/.test(text)) return 'human-phone-call';
      if (/(look up|upward|sky|ceiling)/.test(text)) return 'human-looking-up';
      if (/(look down|floor|ground)/.test(text)) return 'human-looking-down';
      if (/(profile|side)/.test(text)) return 'human-profile';
      return 'human-portrait';
    case 'Insert':
      return 'human-hand';
    case 'Over-the-Shoulder':
      return 'human-ots';
    case 'Two Shot':
      return 'human-two-shot';
    case 'POV':
      return 'human-hand';
    default:
      if (/(run|sprint|chase|flee)/.test(text)) return 'human-running';
      if (/(crouch|kneel|hide)/.test(text)) return 'human-crouching';
      if (/(point|gesture)/.test(text)) return 'human-pointing';
      if (/(sit|chair|console|desk)/.test(text)) return 'human-sitting';
      if (/(walk|creep|step|stride)/.test(text)) return 'human-walking';
      if (/(doorway|threshold|silhouette)/.test(text)) return 'human-doorway';
      return 'human-standing';
  }
}

export function deriveGeneratorConfigFromShot(
  project: Project,
  scene: Scene,
  shot: Shot,
): ShotImageGenConfig {
  const env = detectEnvironment(scene, shot);
  const tod = detectTimeOfDay(scene, shot);
  const text = `${scene.description} ${shot.action} ${shot.notes}`.toLowerCase();

  let foreground: ForegroundFrameType = 'none';
  if (shot.shotType === 'Over-the-Shoulder') foreground = 'ots-silhouette';
  else if (/(door|doorway|ajar)/.test(text) && shot.shotType !== 'Insert') {
    foreground = 'doorframe';
  } else if (/(window|glass|rain on glass)/.test(text)) {
    foreground = 'window-mullion';
  }

  const lightDirection: LightDirection =
    /(silhouette|backlight|rim)/.test(text)
      ? 'backlight'
      : tod === 'night'
        ? 'top-left'
        : 'top-right';

  return {
    aspectRatio: project.aspectRatio,
    shotType: shot.shotType,
    angle: shot.angle,
    lensMm: parseLensFocalLength(shot.lens || project.settings.defaultLens),
    movement: shot.movement,
    style: tod === 'night' ? 'noir-ink' : 'charcoal-wash',
    environment: env,
    timeOfDay: tod,
    lightDirection,
    foreground,
    poseAssetId: detectPoseAsset(shot),
    hazeAmount: tod === 'night' ? 0.55 : 0.3,
    rainAmount: /(rain|wet|storm|drizzle)/.test(text) ? 0.65 : 0,
    grainAmount: 0.45,
    showCameraOverlay: shot.movement !== 'Static',
  };
}

function getHorizonRatio(angle: CameraAngle): number {
  switch (angle) {
    case "Worm's Eye":
      return 0.84;
    case 'Low':
      return 0.7;
    case 'High':
      return 0.28;
    case "Bird's Eye":
      return 0.14;
    case 'Dutch':
      return 0.52;
    case 'Eye Level':
    default:
      return 0.52;
  }
}

function drawPaperGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  amount: number,
): void {
  if (amount <= 0.02) return;
  const tileSize = 128;
  const tile = document.createElement('canvas');
  tile.width = tileSize;
  tile.height = tileSize;
  const tctx = tile.getContext('2d');
  if (!tctx) return;

  const img = tctx.createImageData(tileSize, tileSize);
  const d = img.data;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const alphaMax = Math.round(amount * 26);

  for (let i = 0; i < d.length; i += 4) {
    const v = rand() > 0.5 ? 255 : 22;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = Math.round(rand() * alphaMax);
  }
  tctx.putImageData(img, 0, 0);

  const pattern = ctx.createPattern(tile, 'repeat');
  if (pattern) {
    ctx.save();
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function drawHatchingLines(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spacing: number,
  opacity: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = `rgba(18, 20, 24, ${opacity})`;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let offset = -h; offset < w + h; offset += spacing) {
    ctx.moveTo(x + offset, y + h);
    ctx.lineTo(x + offset + h * 0.75, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawAssetToCanvas(
  ctx: CanvasRenderingContext2D,
  assetId: string,
  x: number,
  y: number,
  w: number,
  h: number,
  style: StoryboardRenderStyle,
  opacity = 1,
): void {
  const def = getAssetDefinition(assetId);
  if (!def) return;
  const sx = w / def.viewBoxSize;
  const sy = h / def.viewBoxSize;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);

  for (const el of def.elements) {
    ctx.save();
    const baseOpacity = (el.opacity ?? 1) * opacity;
    ctx.globalAlpha = style === 'rough-pencil' ? baseOpacity * 0.78 : baseOpacity;
    const path = new Path2D(el.d);

    if (el.fill && el.fill !== 'none') {
      if (style === 'noir-ink' && el.fill === '#363940') {
        ctx.fillStyle = '#141518';
      } else {
        ctx.fillStyle = el.fill;
      }
      ctx.fill(path);
    }
    if (el.stroke && el.stroke !== 'none') {
      ctx.strokeStyle = style === 'rough-pencil' ? '#2c3038' : el.stroke;
      ctx.lineWidth = el.strokeWidth ?? 1.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke(path);
    }
    ctx.restore();
  }
  ctx.restore();
}

function renderBackgroundEnvironment(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  config: ShotImageGenConfig,
): void {
  const isNight = config.timeOfDay === 'night';
  const isDusk = config.timeOfDay === 'dusk';

  // Sky / Ambient Plane
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  if (isNight) {
    skyGrad.addColorStop(0, config.style === 'noir-ink' ? '#191b20' : '#3a3e47');
    skyGrad.addColorStop(1, '#9ca2ad');
  } else if (isDusk) {
    skyGrad.addColorStop(0, '#7c828e');
    skyGrad.addColorStop(1, '#e6e4de');
  } else {
    skyGrad.addColorStop(0, '#dcdfe5');
    skyGrad.addColorStop(1, '#f7f6f2');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, horizonY + 4);

  // Ground Plane
  const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  if (isNight) {
    groundGrad.addColorStop(0, '#8f949e');
    groundGrad.addColorStop(1, config.style === 'noir-ink' ? '#22252c' : '#4a4e57');
  } else {
    groundGrad.addColorStop(0, '#ebebe6');
    groundGrad.addColorStop(1, '#c5c8cf');
  }
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Optional background shallow-DOF compression for long lenses (75mm+)
  ctx.save();
  if (config.lensMm >= 75 && 'filter' in ctx) {
    const blurPx = Math.min(4.5, (config.lensMm - 65) / 18);
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
  }

  const vpX = w * 0.5;
  const vpY = horizonY;

  if (config.environment === 'auto-alley' || config.environment === 'street') {
    // Receding buildings on left & right with recessed architectural windows
    const buildingScale = config.lensMm <= 28 ? 1.08 : config.lensMm >= 85 ? 0.85 : 1;
    const bW = w * 0.28 * buildingScale;
    const bH = h * 0.82;
    drawAssetToCanvas(ctx, 'prop-building', -w * 0.02, horizonY - bH * 0.86, bW, bH, config.style, 0.72);
    drawAssetToCanvas(ctx, 'prop-building', w - bW * 0.96, horizonY - bH * 0.82, bW, bH, config.style, 0.72);

    // Perspective converging curb/alley lines
    ctx.strokeStyle = 'rgba(17, 18, 20, 0.75)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(w * 0.04, h);
    ctx.lineTo(vpX - w * 0.07, vpY);
    ctx.moveTo(w * 0.96, h);
    ctx.lineTo(vpX + w * 0.07, vpY);
    ctx.stroke();

    // Wet ground reflection sheen
    if (isNight || config.rainAmount > 0.2) {
      const sheen = ctx.createLinearGradient(vpX, vpY, vpX, h);
      sheen.addColorStop(0, 'rgba(255,255,255,0.65)');
      sheen.addColorStop(1, 'rgba(255,255,255,0.06)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.moveTo(vpX - w * 0.04, vpY);
      ctx.lineTo(vpX + w * 0.04, vpY);
      ctx.lineTo(vpX + w * 0.22, h);
      ctx.lineTo(vpX - w * 0.22, h);
      ctx.closePath();
      ctx.fill();
    }

    if (config.environment === 'street' && config.shotType !== 'Close-Up' && config.shotType !== 'Extreme Close-Up') {
      drawAssetToCanvas(ctx, 'prop-car', w * 0.63, horizonY - h * 0.06, w * 0.22, h * 0.24, config.style, 0.82);
    }
  } else if (config.environment === 'corridor') {
    const innerW = w * 0.32;
    const innerH = h * 0.52;
    const ix = (w - innerW) / 2;
    const iy = Math.max(h * 0.12, horizonY - innerH * 0.55);

    // Left & right perspective walls
    ctx.fillStyle = 'rgba(54, 57, 64, 0.32)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ix, iy);
    ctx.lineTo(ix, iy + innerH);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(20, 22, 26, 0.42)';
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(ix + innerW, iy);
    ctx.lineTo(ix + innerW, iy + innerH);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ix, iy);
    ctx.moveTo(w, 0);
    ctx.lineTo(ix + innerW, iy);
    ctx.moveTo(0, h);
    ctx.lineTo(ix, iy + innerH);
    ctx.moveTo(w, h);
    ctx.lineTo(ix + innerW, iy + innerH);
    ctx.stroke();

    drawAssetToCanvas(ctx, 'prop-door', w * 0.43, iy + innerH * 0.08, w * 0.14, innerH * 0.92, config.style, 0.9);
  } else if (config.environment === 'room') {
    const wallX = w * 0.26;
    ctx.fillStyle = 'rgba(54, 57, 64, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(wallX, 0);
    ctx.lineTo(wallX, horizonY + h * 0.2);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(wallX, 0);
    ctx.lineTo(wallX, horizonY + h * 0.2);
    ctx.lineTo(w, horizonY + h * 0.2);
    ctx.moveTo(wallX, horizonY + h * 0.2);
    ctx.lineTo(0, h);
    ctx.stroke();

    drawAssetToCanvas(ctx, 'prop-window', w * 0.62, h * 0.12, w * 0.22, h * 0.36, config.style, 0.8);
    if (config.shotType !== 'Close-Up' && config.shotType !== 'Extreme Close-Up') {
      drawAssetToCanvas(ctx, 'prop-table', w * 0.34, horizonY + h * 0.05, w * 0.32, h * 0.34, config.style, 0.85);
    }
  }

  ctx.restore();

  // Hand-drawn tonal hatching on shadowed side walls / edges
  if (config.style !== 'rough-pencil') {
    drawHatchingLines(ctx, 0, 0, w * 0.22, h, 14, 0.14);
  }

  // Atmospheric haze compression layer
  if (config.hazeAmount > 0.05) {
    const hazeGrad = ctx.createRadialGradient(
      w * 0.5,
      horizonY,
      w * 0.06,
      w * 0.5,
      horizonY,
      w * 0.62,
    );
    const hazeAlpha = Math.min(0.65, config.hazeAmount * 0.72);
    hazeGrad.addColorStop(0, `rgba(247, 246, 242, ${hazeAlpha})`);
    hazeGrad.addColorStop(1, 'rgba(247, 246, 242, 0)');
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, 0, w, h);
  }
}

function renderMidgroundSubject(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  config: ShotImageGenConfig,
): void {
  // Position and scale character/subject naturally using Rule of Thirds + Headroom
  let subW = w * 0.32;
  let subH = h * 0.75;
  let subX = (w - subW) / 2;
  let subY = h - subH;

  switch (config.shotType) {
    case 'Extreme Close-Up':
      subW = w * 0.74;
      subH = h * 0.78;
      subX = (w - subW) / 2;
      subY = (h - subH) / 2;
      break;
    case 'Close-Up':
    case 'Medium Close-Up': {
      const size = h * (config.shotType === 'Close-Up' ? 0.96 : 0.82);
      subW = size;
      subH = size;
      subX = w * 0.5 - subW * 0.5;
      subY = h - subH * 0.92; // proper headroom
      break;
    }
    case 'Insert':
      subW = w * 0.54;
      subH = h * 0.8;
      subX = w * 0.14;
      subY = h * 0.14;
      break;
    case 'POV':
      // POV target frame + foreground reaching hand
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111214';
      ctx.lineWidth = 4;
      ctx.fillRect(w * 0.25, h * 0.14, w * 0.5, h * 0.56);
      ctx.strokeRect(w * 0.25, h * 0.14, w * 0.5, h * 0.56);
      ctx.strokeStyle = '#7b808b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.25, h * 0.42);
      ctx.lineTo(w * 0.75, h * 0.42);
      ctx.moveTo(w * 0.5, h * 0.14);
      ctx.lineTo(w * 0.5, h * 0.7);
      ctx.stroke();
      ctx.restore();

      subW = w * 0.34;
      subH = h * 0.52;
      subX = w * 0.05;
      subY = h * 0.48;
      break;
    case 'Over-the-Shoulder':
    case 'Two Shot':
      subW = w * 0.62;
      subH = h * 0.84;
      subX = (w - subW) / 2;
      subY = h - subH * 0.96;
      break;
    case 'Extreme Wide':
      subH = h * 0.34;
      subW = subH * 0.55;
      subX = w * 0.5 - subW * 0.5;
      subY = horizonY - subH * 0.68;
      break;
    case 'Wide':
      subH = h * 0.48;
      subW = subH * 0.58;
      subX = w * 0.5 - subW * 0.5;
      subY = horizonY - subH * 0.58;
      break;
    case 'Medium Wide':
      subH = h * 0.68;
      subW = subH * 0.62;
      subX = w * 0.5 - subW * 0.5;
      subY = h - subH * 0.92;
      break;
    case 'Medium':
    default:
      subH = h * 0.86;
      subW = subH * 0.68;
      subX = w * 0.5 - subW * 0.5;
      subY = h * 0.12;
      break;
  }

  // Rim light halo on dark night shots so subject pops cleanly from background
  if (config.timeOfDay === 'night' || config.lightDirection === 'backlight') {
    ctx.save();
    const rimGrad = ctx.createRadialGradient(
      subX + subW * 0.5,
      subY + subH * 0.42,
      subW * 0.1,
      subX + subW * 0.5,
      subY + subH * 0.45,
      subW * 0.75,
    );
    rimGrad.addColorStop(0, 'rgba(255,255,255,0.72)');
    rimGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(subX - subW * 0.3, subY - subH * 0.2, subW * 1.6, subH * 1.4);
    ctx.restore();
  }

  // Directional cast ground shadow for full-body shots
  if (
    config.shotType === 'Wide' ||
    config.shotType === 'Extreme Wide' ||
    config.shotType === 'Medium Wide'
  ) {
    const dirSign = config.lightDirection === 'top-right' ? -1 : 1;
    ctx.save();
    ctx.fillStyle = 'rgba(17, 18, 20, 0.32)';
    ctx.beginPath();
    ctx.ellipse(
      subX + subW * 0.5 + dirSign * subW * 0.45,
      subY + subH * 0.97,
      subW * 0.65,
      subH * 0.08,
      dirSign * 0.12,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
  }

  drawAssetToCanvas(ctx, config.poseAssetId, subX, subY, subW, subH, config.style, 1);
}

function renderLightingAndAtmosphere(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: ShotImageGenConfig,
): void {
  // Key light volumetric shaft + opposite directional chiaroscuro shadow
  ctx.save();
  let lx = 0;
  let ly = 0;
  let tx = w;
  let ty = h;
  if (config.lightDirection === 'top-right') {
    lx = w;
    tx = 0;
  } else if (config.lightDirection === 'overhead') {
    lx = w * 0.5;
    tx = w * 0.5;
  } else if (config.lightDirection === 'underlit') {
    lx = w * 0.5;
    ly = h;
    tx = w * 0.5;
    ty = 0;
  }

  if (config.lightDirection !== 'backlight') {
    ctx.globalCompositeOperation = 'multiply';
    const shadowGrad = ctx.createLinearGradient(lx, ly, tx, ty);
    shadowGrad.addColorStop(0, 'rgba(255,255,255,0)');
    shadowGrad.addColorStop(0.65, 'rgba(140,145,155,0.16)');
    shadowGrad.addColorStop(1, 'rgba(20,22,26,0.52)');
    ctx.fillStyle = shadowGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // Subtle volumetric light cone
  if (config.timeOfDay === 'night' || config.environment === 'room') {
    ctx.globalCompositeOperation = 'screen';
    const beamGrad = ctx.createLinearGradient(lx, ly, w * 0.55, h * 0.85);
    beamGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
    beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(w * 0.82, h);
    ctx.lineTo(w * 0.24, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Foreground framing planes (classic storyboard depth trick)
  if (config.foreground !== 'none') {
    ctx.save();
    if (config.lensMm >= 50 && 'filter' in ctx) {
      ctx.filter = 'blur(2.5px)';
    }
    ctx.fillStyle = '#111214';
    if (config.foreground === 'doorframe') {
      ctx.fillRect(0, 0, w * 0.08, h);
      ctx.fillRect(w * 0.92, 0, w * 0.08, h);
      ctx.fillRect(0, 0, w, h * 0.06);
    } else if (config.foreground === 'window-mullion') {
      ctx.fillRect(w * 0.18, 0, w * 0.025, h);
      ctx.fillRect(0, h * 0.22, w, h * 0.025);
    } else if (config.foreground === 'ots-silhouette' && config.shotType !== 'Over-the-Shoulder') {
      ctx.beginPath();
      ctx.arc(w * 0.12, h * 0.42, h * 0.2, 0, Math.PI * 2);
      ctx.ellipse(w * 0.08, h * 0.92, w * 0.18, h * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Rain streaks
  if (config.rainAmount > 0.05) {
    ctx.save();
    const count = Math.round(config.rainAmount * 220);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 1.4;
    let s = 9182;
    const rand = () => {
      s = (s * 48271) % 2147483647;
      return (s - 1) / 2147483646;
    };
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const rx = rand() * w;
      const ry = rand() * h;
      const len = 24 + rand() * 44;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.18, ry + len);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function renderCameraOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  movement: CameraMovement,
): void {
  if (movement === 'Static') return;

  ctx.save();
  if (movement === 'Dolly In' || movement === 'Dolly Out' || movement === 'Zoom') {
    const box = createCameraMoveBox(
      w,
      h,
      movement === 'Dolly Out' ? 'out' : 'in',
      '#111214',
    );
    ctx.strokeStyle = '#111214';
    ctx.fillStyle = '#111214';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(box.startX, box.startY, box.startWidth, box.startHeight);
    ctx.setLineDash([]);
    ctx.strokeRect(box.endX, box.endY, box.endWidth, box.endHeight);
    if (box.label) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(box.endX + 10, box.endY + 10, box.label.length * 11 + 18, 26);
      ctx.strokeRect(box.endX + 10, box.endY + 10, box.label.length * 11 + 18, 26);
      ctx.fillStyle = '#111214';
      ctx.font = '700 15px sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(box.label, box.endX + 19, box.endY + 23);
    }
  } else {
    const preset =
      movement === 'Pan'
        ? 'Pan Right'
        : movement === 'Tilt'
          ? 'Tilt Up'
          : movement === 'Crane'
            ? 'Crane Up'
            : movement === 'Handheld'
              ? 'Handheld'
              : 'Tracking';
    const arrow = createCameraArrowForPreset(preset, w, h, '#111214');
    const [x1, y1, x2, y2] = arrow.points;

    if (arrow.wavy) {
      const pts = buildWavyLinePoints(x1, y1, x2, y2);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0] ?? x1, pts[1] ?? y1);
      for (let i = 2; i < pts.length - 1; i += 2) {
        ctx.lineTo(pts[i] ?? x2, pts[i + 1] ?? y2);
      }
      ctx.stroke();

      ctx.strokeStyle = '#111214';
      ctx.lineWidth = 4.5;
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#111214';
      ctx.lineWidth = 4.5;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Arrowhead
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.fillStyle = '#111214';
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 20 * Math.cos(angle - Math.PI / 6), y2 - 20 * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - 20 * Math.cos(angle + Math.PI / 6), y2 - 20 * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function renderStoryboardFrameCanvas(
  canvas: HTMLCanvasElement,
  config: ShotImageGenConfig,
  targetWidth = 1600,
): void {
  const ratio = getAspectRatioNumber(config.aspectRatio);
  const w = targetWidth;
  const h = Math.max(300, Math.round(targetWidth / ratio));
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#f4f2ec';
  ctx.fillRect(0, 0, w, h);

  const horizonY = Math.round(h * getHorizonRatio(config.angle));

  ctx.save();
  if (config.angle === 'Dutch') {
    ctx.translate(w / 2, h / 2);
    ctx.rotate((-7 * Math.PI) / 180);
    ctx.scale(1.12, 1.12);
    ctx.translate(-w / 2, -h / 2);
  }

  renderBackgroundEnvironment(ctx, w, h, horizonY, config);
  renderMidgroundSubject(ctx, w, h, horizonY, config);
  renderLightingAndAtmosphere(ctx, w, h, config);
  ctx.restore();

  if (config.showCameraOverlay) {
    renderCameraOverlay(ctx, w, h, config.movement);
  }

  drawPaperGrain(ctx, w, h, config.grainAmount);

  // Subtle corner lens/framing vignette
  const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.35, w / 2, h / 2, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(15,17,20,0.16)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

export async function generateStoryboardImageBlob(
  config: ShotImageGenConfig,
): Promise<{ blob: Blob; mimeType: string; width: number; height: number }> {
  const canvas = document.createElement('canvas');
  renderStoryboardFrameCanvas(canvas, config, 1600);

  const toBlob = (mime: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), mime, 0.9));

  let blob = await toBlob('image/webp');
  let mimeType = 'image/webp';
  if (!blob || blob.type !== 'image/webp') {
    blob = await toBlob('image/jpeg');
    mimeType = 'image/jpeg';
  }
  if (!blob) {
    throw new Error('Failed to encode generated storyboard frame.');
  }

  return {
    blob,
    mimeType,
    width: canvas.width,
    height: canvas.height,
  };
}
