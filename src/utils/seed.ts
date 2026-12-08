import type { Project } from '../types';
import { DEFAULT_DRAWING_LAYERS, type DrawingData } from '../types/drawing';
import { createDefaultProjectSettings, renumberProject } from './projectHelpers';
import { generateId } from './id';

const INK = '#111214';
const CHARCOAL = '#363940';
const MID_GRAY = '#7b808b';
const WASH_GRAY = '#c4c7ce';
const PAPER = '#f7f7f4';

function makeFrame(shapes: DrawingData['shapes']): DrawingData {
  return {
    width: 1200,
    height: 502,
    backgroundColor: PAPER,
    layers: DEFAULT_DRAWING_LAYERS.map((l) => ({ ...l })),
    guides: {
      horizon: true,
      center: false,
      safeArea: true,
      thirds: true,
      vanishingPoint: false,
      vanishingPointX: 600,
      vanishingPointY: 251,
      grid: false,
    },
    shapes,
  };
}

export function createSampleProject(): Project {
  const now = new Date().toISOString();

  const project: Project = {
    id: generateId(),
    title: 'THE LAST CALL',
    director: 'Elena Vance',
    writer: 'Marcus Sterling',
    genre: 'Neo-Noir Thriller',
    logline:
      'Minutes before the citywide blackout, a night-shift dispatcher intercepts a distress call from her own abandoned apartment.',
    format: 'Short Film',
    aspectRatio: '2.39:1',
    createdAt: now,
    updatedAt: now,
    settings: {
      ...createDefaultProjectSettings(),
      defaultLens: '40mm Anamorphic',
      defaultDuration: 4,
    },
    scenes: [
      {
        id: generateId(),
        number: 1,
        heading: 'RAIN-SLICKED ALLEY',
        intExt: 'EXT',
        location: 'DOWNTOWN ALLEY / PHONE BOOTH',
        timeOfDay: 'NIGHT',
        description:
          'Heavy rain lashes neon puddles. A lone glass phone booth glows in the fog.',
        characters: ['MARA', 'CALLER (V.O.)'],
        props: ['Payphone handset', 'Trench coat', 'Flickering streetlamp'],
        notes: 'Shoot wet-down asphalt for reflections. High-contrast noir backlight.',
        collapsed: false,
        shots: [
          {
            id: generateId(),
            number: 1,
            shotType: 'Wide',
            angle: 'Low',
            lens: '28mm',
            movement: 'Dolly In',
            duration: 5,
            action:
              'Slow push down the glistening alley toward the glowing phone booth at the far wall. Rain streaks across the backlight.',
            dialogue: '',
            sound: 'Heavy rain hiss, distant subway rumble, sharp metallic phone ring.',
            notes: 'Hold 2s before dolly engages. Let the ring cut through ambient city drone.',
            drawing: makeFrame([
              { id: 's1-sky', layerId: 'background', type: 'shade', points: [0, 0, 1200, 0, 1200, 325, 0, 325], fill: WASH_GRAY, stroke: WASH_GRAY, strokeWidth: 0, opacity: 0.45, isMultiply: true },
              { id: 's1-1', layerId: 'background', type: 'line', points: [0, 325, 1200, 325], stroke: MID_GRAY, strokeWidth: 2.5 },
              { id: 's1-2', layerId: 'background', type: 'line', points: [60, 502, 520, 325], stroke: INK, strokeWidth: 3 },
              { id: 's1-3', layerId: 'background', type: 'line', points: [1140, 502, 680, 325], stroke: INK, strokeWidth: 3 },
              { id: 's1-bg1', layerId: 'background', type: 'asset', assetId: 'prop-building', x: 70, y: 36, width: 280, height: 344, stroke: INK, strokeWidth: 2, opacity: 0.8 },
              { id: 's1-bg2', layerId: 'background', type: 'asset', assetId: 'prop-building', x: 850, y: 50, width: 270, height: 330, stroke: INK, strokeWidth: 2, opacity: 0.8 },
              { id: 's1-sh', layerId: 'background', type: 'shade', points: [60, 502, 520, 325, 680, 325, 1140, 502], fill: MID_GRAY, stroke: MID_GRAY, strokeWidth: 0, opacity: 0.45, isMultiply: true },
              { id: 's1-4', layerId: 'characters', type: 'rectangle', x: 548, y: 152, width: 104, height: 178, stroke: INK, strokeWidth: 3.5, fill: '#ffffff' },
              { id: 's1-ch', layerId: 'characters', type: 'asset', assetId: 'human-standing', x: 560, y: 175, width: 80, height: 150, stroke: INK, strokeWidth: 2 },
              { id: 's1-5', layerId: 'annotations', type: 'cameraBox', startX: 110, startY: 46, startWidth: 980, startHeight: 410, endX: 375, endY: 110, endWidth: 450, endHeight: 282, label: 'DOLLY IN', stroke: INK, strokeWidth: 3.5, opacity: 0.9 },
            ]),
          },
          {
            id: generateId(),
            number: 2,
            shotType: 'Medium',
            angle: 'Eye Level',
            lens: '50mm',
            movement: 'Handheld',
            duration: 4,
            action:
              'MARA steps under the awning, hesitates with her hand hovering over the receiver, rain dripping from her collar.',
            dialogue: '',
            sound: 'Phone ring abruptly stops mid-trill, wet footsteps stop.',
            notes: 'Subtle handheld breath; rack focus from rain on glass to Mara’s eyes.',
            drawing: makeFrame([
              { id: 's1-2s', layerId: 'background', type: 'shade', points: [0, 0, 440, 0, 390, 502, 0, 502], fill: WASH_GRAY, stroke: WASH_GRAY, strokeWidth: 0, opacity: 0.6, isMultiply: true },
              { id: 's1-2w', layerId: 'background', type: 'asset', assetId: 'prop-window', x: 690, y: 65, width: 220, height: 190, stroke: INK, strokeWidth: 2, opacity: 0.75 },
              { id: 's1-2a', layerId: 'characters', type: 'asset', assetId: 'human-walking', x: 430, y: 82, width: 225, height: 390, stroke: INK, strokeWidth: 2 },
              { id: 's1-2c', layerId: 'background', type: 'rectangle', x: 755, y: 120, width: 105, height: 310, stroke: INK, strokeWidth: 3.5, fill: '#ffffff' },
              { id: 's1-2d', layerId: 'annotations', type: 'cameraArrow', points: [360, 435, 635, 435], preset: 'Handheld', label: 'HANDHELD', doubleLine: true, wavy: true, stroke: INK, strokeWidth: 4, opacity: 0.88 },
            ]),
          },
          {
            id: generateId(),
            number: 3,
            shotType: 'Close-Up',
            angle: 'Dutch',
            lens: '85mm',
            movement: 'Static',
            duration: 4,
            action:
              'Tight on the receiver pressed to Mara’s ear. Her breath fogs the cold plastic as static crackles.',
            dialogue: 'MARA: "Hello? Who is this?"\nCALLER (V.O.): "Don’t turn around, Mara."',
            sound: 'Analog line hiss, distorted breathing through earpiece.',
            notes: '5° Dutch tilt to signal unease. Shallow DOF — f/2.0.',
            drawing: makeFrame([
              { id: 's1-3s1', layerId: 'background', type: 'shade', points: [0, 0, 520, 0, 420, 502, 0, 502], fill: WASH_GRAY, stroke: WASH_GRAY, strokeWidth: 0, opacity: 0.6, isMultiply: true },
              { id: 's1-3s2', layerId: 'background', type: 'shade', points: [850, 0, 1200, 0, 1200, 502, 920, 502], fill: CHARCOAL, stroke: CHARCOAL, strokeWidth: 0, opacity: 0.35, isMultiply: true },
              { id: 's1-3p', layerId: 'characters', type: 'asset', assetId: 'human-portrait', x: 350, y: 20, width: 470, height: 470, stroke: INK, strokeWidth: 2, rotation: -3 },
              { id: 's1-3ph', layerId: 'characters', type: 'asset', assetId: 'prop-phone', x: 455, y: 185, width: 95, height: 155, stroke: INK, strokeWidth: 2, rotation: -12 },
            ]),
          },
        ],
      },
      {
        id: generateId(),
        number: 2,
        heading: 'DISPATCH CONTROL ROOM',
        intExt: 'INT',
        location: 'METRO DISPATCH CENTER',
        timeOfDay: 'NIGHT',
        description:
          'Rows of CRT consoles bathe the cavernous room in cool light. Clock ticks toward 11:58 PM.',
        characters: ['MARA', 'SUPERVISOR COLE'],
        props: ['Headset', 'Waveform monitor', 'Red emergency binder', 'Coffee thermos'],
        notes: 'Contrasting screen glow against deep studio shadows.',
        collapsed: false,
        shots: [
          {
            id: generateId(),
            number: 1,
            shotType: 'Over-the-Shoulder',
            angle: 'Eye Level',
            lens: '40mm',
            movement: 'Pan',
            duration: 5,
            action:
              'Over Cole’s shoulder as Mara rushes to her console and patches the tape reel. Pan right onto the live trace map.',
            dialogue: 'COLE: "Every landline in Sector 4 went dead an hour ago."',
            sound: 'Teletype clicks, magnetic tape whirring to speed.',
            notes: 'Keep Cole soft in foreground left third.',
            drawing: makeFrame([
              { id: 's2-1bg', layerId: 'background', type: 'asset', assetId: 'prop-table', x: 520, y: 265, width: 540, height: 225, stroke: INK, strokeWidth: 2, opacity: 0.85 },
              { id: 's2-1a', layerId: 'characters', type: 'asset', assetId: 'human-sitting', x: 70, y: 130, width: 290, height: 355, stroke: INK, strokeWidth: 2 },
              { id: 's2-1m', layerId: 'characters', type: 'asset', assetId: 'human-portrait', x: 515, y: 72, width: 220, height: 220, stroke: INK, strokeWidth: 2 },
              { id: 's2-1b', layerId: 'background', type: 'rectangle', x: 750, y: 92, width: 340, height: 195, stroke: INK, strokeWidth: 3.5, fill: '#ffffff' },
              { id: 's2-1c', layerId: 'characters', type: 'pencil', points: [770, 190, 825, 190, 855, 125, 895, 245, 935, 155, 975, 205, 1065, 205], pressures: [0.4, 0.6, 0.8, 0.9, 0.8, 0.6, 0.4], stroke: INK, strokeWidth: 5, smoothed: true },
              { id: 's2-1d', layerId: 'annotations', type: 'cameraArrow', points: [390, 215, 725, 215], preset: 'Pan Right', label: 'PAN R', doubleLine: true, stroke: INK, strokeWidth: 4.5, opacity: 0.9 },
            ]),
          },
          {
            id: generateId(),
            number: 2,
            shotType: 'POV',
            angle: 'Eye Level',
            lens: '35mm',
            movement: 'Zoom',
            duration: 3,
            action:
              'Mara’s POV of the vector grid locking onto a blinking coordinate: her own building address.',
            dialogue: '',
            sound: 'Three sharp sonar-like trace beeps; room hum drops out.',
            notes: 'Slow optical push/zoom into the blinking pin.',
            drawing: makeFrame([
              { id: 's2-2bg', layerId: 'background', type: 'shade', points: [0, 0, 1200, 0, 1200, 502, 0, 502], fill: WASH_GRAY, stroke: WASH_GRAY, strokeWidth: 0, opacity: 0.35, isMultiply: true },
              { id: 's2-2scr', layerId: 'background', type: 'rectangle', x: 250, y: 55, width: 700, height: 340, stroke: INK, strokeWidth: 4, fill: '#ffffff' },
              { id: 's2-2g1', layerId: 'background', type: 'line', points: [250, 168, 950, 168], stroke: MID_GRAY, strokeWidth: 1.5 },
              { id: 's2-2g2', layerId: 'background', type: 'line', points: [250, 282, 950, 282], stroke: MID_GRAY, strokeWidth: 1.5 },
              { id: 's2-2g3', layerId: 'background', type: 'line', points: [480, 55, 480, 395], stroke: MID_GRAY, strokeWidth: 1.5 },
              { id: 's2-2g4', layerId: 'background', type: 'line', points: [720, 55, 720, 395], stroke: MID_GRAY, strokeWidth: 1.5 },
              { id: 's2-2pin', layerId: 'characters', type: 'circle', x: 645, y: 205, radius: 26, stroke: INK, strokeWidth: 4 },
              { id: 's2-2txt', layerId: 'characters', type: 'text', x: 682, y: 185, text: 'APT 4B — ACTIVE', fontSize: 22, stroke: INK, strokeWidth: 1 },
              { id: 's2-2hnd', layerId: 'characters', type: 'asset', assetId: 'human-hand', x: 40, y: 235, width: 390, height: 265, stroke: INK, strokeWidth: 2 },
              { id: 's2-2cam', layerId: 'annotations', type: 'cameraBox', startX: 280, startY: 75, startWidth: 640, startHeight: 300, endX: 495, endY: 135, endWidth: 300, endHeight: 150, label: 'ZOOM IN', stroke: INK, strokeWidth: 3.5, opacity: 0.9 },
            ]),
          },
          {
            id: generateId(),
            number: 3,
            shotType: 'Extreme Close-Up',
            angle: 'Eye Level',
            lens: '100mm Macro',
            movement: 'Static',
            duration: 2,
            action:
              'Mara’s eyes widen in the monitor reflection. Power grid indicator flips from NORMAL to CRITICAL.',
            dialogue: 'MARA: "That’s my floor."',
            sound: 'High-pitched capacitor whine.',
            notes: 'Match-cut audio whine into Scene 3 stairwell.',
            drawing: makeFrame([
              { id: 's2-3s1', layerId: 'background', type: 'shade', points: [0, 0, 1200, 0, 1200, 75, 0, 75], fill: CHARCOAL, stroke: CHARCOAL, strokeWidth: 0, opacity: 0.4, isMultiply: true },
              { id: 's2-3s2', layerId: 'background', type: 'shade', points: [0, 425, 1200, 425, 1200, 502, 0, 502], fill: CHARCOAL, stroke: CHARCOAL, strokeWidth: 0, opacity: 0.4, isMultiply: true },
              { id: 's2-3eyes', layerId: 'characters', type: 'asset', assetId: 'human-ecu-eyes', x: 180, y: 62, width: 840, height: 375, stroke: INK, strokeWidth: 2 },
            ]),
          },
        ],
      },
      {
        id: generateId(),
        number: 3,
        heading: 'FOURTH FLOOR CORRIDOR',
        intExt: 'INT',
        location: 'APARTMENT 4B HALLWAY',
        timeOfDay: 'NIGHT',
        description:
          'Narrow wallpapered corridor lit by a single dying fluorescent tube. Door 4B stands ajar.',
        characters: ['MARA'],
        props: ['Flashlight', 'Keyring', 'Tape recorder'],
        notes: 'Practical flashlight beam as primary moving key light.',
        collapsed: false,
        shots: [
          {
            id: generateId(),
            number: 1,
            shotType: 'Medium Wide',
            angle: 'Eye Level',
            lens: '32mm',
            movement: 'Tracking',
            duration: 6,
            action:
              'Steadicam tracking backwards ahead of Mara as she creeps down the dark hallway, flashlight beam cutting through dust.',
            dialogue: '',
            sound: 'Creaking floorboards, distant thunder, muffled radio voice inside 4B.',
            notes: 'Match pace to her slow breathing. Fluorescent flickers at 4s mark.',
            drawing: makeFrame([
              { id: 's3-1w1', layerId: 'background', type: 'shade', points: [0, 0, 405, 110, 405, 365, 0, 502], fill: WASH_GRAY, stroke: WASH_GRAY, strokeWidth: 0, opacity: 0.65, isMultiply: true },
              { id: 's3-1w2', layerId: 'background', type: 'shade', points: [1200, 0, 795, 110, 795, 365, 1200, 502], fill: CHARCOAL, stroke: CHARCOAL, strokeWidth: 0, opacity: 0.45, isMultiply: true },
              { id: 's3-1l1', layerId: 'background', type: 'line', points: [0, 0, 405, 110], stroke: INK, strokeWidth: 2.5 },
              { id: 's3-1l2', layerId: 'background', type: 'line', points: [1200, 0, 795, 110], stroke: INK, strokeWidth: 2.5 },
              { id: 's3-1l3', layerId: 'background', type: 'line', points: [0, 502, 405, 365], stroke: INK, strokeWidth: 2.5 },
              { id: 's3-1l4', layerId: 'background', type: 'line', points: [1200, 502, 795, 365], stroke: INK, strokeWidth: 2.5 },
              { id: 's3-1dr', layerId: 'background', type: 'asset', assetId: 'prop-door', x: 505, y: 120, width: 190, height: 245, stroke: INK, strokeWidth: 2 },
              { id: 's3-1ch', layerId: 'characters', type: 'asset', assetId: 'human-walking', x: 465, y: 112, width: 240, height: 375, stroke: INK, strokeWidth: 2 },
              { id: 's3-1cam', layerId: 'annotations', type: 'cameraArrow', points: [400, 455, 800, 455], preset: 'Tracking', label: 'STEADICAM BACK', doubleLine: true, stroke: INK, strokeWidth: 4, opacity: 0.88 },
            ]),
          },
          {
            id: generateId(),
            number: 2,
            shotType: 'Insert',
            angle: 'High',
            lens: '65mm',
            movement: 'Static',
            duration: 2,
            action:
              'The brass doorknob turns silently from the inside just before Mara reaches it.',
            dialogue: '',
            sound: 'Sharp brass latch click.',
            notes: 'Tight insert on hand + knob.',
            drawing: makeFrame([
              { id: 's3-2s', layerId: 'background', type: 'shade', points: [0, 0, 1200, 0, 1200, 502, 0, 502], fill: WASH_GRAY, stroke: WASH_GRAY, strokeWidth: 0, opacity: 0.35, isMultiply: true },
              { id: 's3-2plate', layerId: 'background', type: 'rectangle', x: 685, y: 78, width: 240, height: 350, stroke: INK, strokeWidth: 3.5, fill: CHARCOAL },
              { id: 's3-2knob', layerId: 'background', type: 'circle', x: 805, y: 248, radius: 68, stroke: INK, strokeWidth: 3.5, fill: WASH_GRAY },
              { id: 's3-2hand', layerId: 'characters', type: 'asset', assetId: 'human-hand', x: 145, y: 72, width: 615, height: 385, stroke: INK, strokeWidth: 2 },
            ]),
          },
          {
            id: generateId(),
            number: 3,
            shotType: 'Close-Up',
            angle: 'Low',
            lens: '50mm',
            movement: 'Dolly Out',
            duration: 4,
            action:
              'As the door swings wide, the hallway lights cut completely to black — only Mara’s stunned expression remains against the window skyline.',
            dialogue: 'MARA: "Wait—"',
            sound: 'Massive breaker clunk. Total silence. Cut to black.',
            notes: 'End frame holds 1.5s in silhouette before smash cut to credits.',
            drawing: makeFrame([
              { id: 's3-3s', layerId: 'background', type: 'shade', points: [0, 0, 1200, 0, 1200, 502, 0, 502], fill: CHARCOAL, stroke: CHARCOAL, strokeWidth: 0, opacity: 0.45, isMultiply: true },
              { id: 's3-3win', layerId: 'background', type: 'asset', assetId: 'prop-window', x: 430, y: 36, width: 340, height: 280, stroke: INK, strokeWidth: 2, opacity: 0.55 },
              { id: 's3-3face', layerId: 'characters', type: 'asset', assetId: 'human-portrait', x: 375, y: 28, width: 450, height: 450, stroke: INK, strokeWidth: 2 },
              { id: 's3-3cam', layerId: 'annotations', type: 'cameraBox', startX: 335, startY: 95, startWidth: 530, startHeight: 312, endX: 95, endY: 36, endWidth: 1010, endHeight: 430, label: 'DOLLY OUT', stroke: INK, strokeWidth: 3.5, opacity: 0.88 },
            ]),
          },
        ],
      },
    ],
  };

  return renumberProject(project);
}
