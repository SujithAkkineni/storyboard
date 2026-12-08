import type { DrawingLayerId } from '../types/drawing';
import { EXTRA_CHARACTER_ASSETS } from './extraCharacterAssets';

export interface AssetPathElement {
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}

export interface StoryboardAssetDef {
  id: string;
  name: string;
  category: 'figures' | 'props';
  defaultLayer: DrawingLayerId;
  viewBoxSize: number;
  /** Legacy simple paths (fallback / icon preview) */
  paths: string[];
  /** Detailed multi-tone monochrome vector elements */
  elements: AssetPathElement[];
  defaultWidth: number;
  defaultHeight: number;
}

const INK = '#111214';
const CHARCOAL = '#363940';
const MID_GRAY = '#7b808b';
const WASH_GRAY = '#c4c7ce';
const PAPER = '#f7f7f4';

export const STORYBOARD_ASSETS: StoryboardAssetDef[] = [
  // Realistic Human Portrait (Close-Up Head & Shoulders with human features)
  {
    id: 'human-portrait',
    name: 'Close-Up Face',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 320,
    defaultHeight: 320,
    paths: [
      'M 26 96 C 27 78 34 72 41 69 L 41 58 C 36 53 33 44 33 34 C 33 17 41 9 52 9 C 63 9 70 18 70 34 C 70 44 66 53 60 58 L 60 69 C 68 72 76 78 78 96 Z',
    ],
    elements: [
      // Coat & shoulders base
      {
        d: 'M 14 98 C 16 79 27 72 40 69 L 61 69 C 74 72 84 80 86 98 Z',
        fill: CHARCOAL,
        stroke: INK,
        strokeWidth: 1.8,
      },
      // Coat lapel highlights & collar folds
      {
        d: 'M 36 70 L 44 96 L 56 96 L 64 70 L 58 68 L 50 86 L 42 68 Z',
        fill: PAPER,
        stroke: INK,
        strokeWidth: 1.4,
      },
      {
        d: 'M 28 73 L 38 96 L 43 96 L 36 71 Z M 72 73 L 62 96 L 57 96 L 64 71 Z',
        fill: INK,
        opacity: 0.85,
      },
      // Neck + cast chin shadow
      {
        d: 'M 42 56 L 41 72 L 50 82 L 59 72 L 58 56 Z',
        fill: WASH_GRAY,
        stroke: INK,
        strokeWidth: 1.3,
      },
      {
        d: 'M 42 56 C 46 62 54 62 58 56 L 58 65 C 52 67 45 64 42 60 Z',
        fill: CHARCOAL,
        opacity: 0.7,
      },
      // Back hair silhouette
      {
        d: 'M 30 48 C 26 30 32 10 51 8 C 69 8 75 24 72 46 C 70 55 66 60 64 56 C 67 40 66 22 51 20 C 37 20 35 38 37 54 C 34 57 31 53 30 48 Z',
        fill: INK,
      },
      // Face oval (lit paper side)
      {
        d: 'M 35 33 C 35 20 42 15 51 15 C 60 15 66 21 66 34 C 66 45 61 54 55 58 C 52 60 49 60 46 58 C 40 54 35 45 35 33 Z',
        fill: PAPER,
        stroke: INK,
        strokeWidth: 1.7,
      },
      // Chiaroscuro cheek & temple shadow plane (right half of face)
      {
        d: 'M 52 17 C 61 17 66 23 66 34 C 66 44 61 54 54 58 C 51 59 50 58 50 54 C 52 49 56 44 57 36 C 57 29 54 22 52 17 Z',
        fill: WASH_GRAY,
        opacity: 0.72,
      },
      // Cheekbone hollow shadow
      {
        d: 'M 37 40 C 39 45 42 49 46 51 C 43 47 40 42 39 38 Z',
        fill: MID_GRAY,
        opacity: 0.55,
      },
      // Ear (left side)
      {
        d: 'M 34 34 C 31 34 31 43 35 45 C 36 42 36 37 34 34 Z',
        fill: WASH_GRAY,
        stroke: INK,
        strokeWidth: 1.2,
      },
      // Hair bangs sweeping across forehead
      {
        d: 'M 34 32 C 35 18 44 12 56 14 C 64 16 68 23 67 31 C 62 24 55 21 47 22 C 41 23 37 27 34 32 Z',
        fill: INK,
      },
      // Eyebrows
      {
        d: 'M 39 30 C 42 28 45 28 48 30 M 54 30 C 57 28 60 28 63 30',
        fill: 'none',
        stroke: INK,
        strokeWidth: 1.6,
      },
      // Eye sockets / upper lid shadows
      {
        d: 'M 39 34 C 42 32 45 32 47 34 C 45 35 42 35 39 34 Z M 54 34 C 57 32 60 32 62 34 C 60 35 57 35 54 34 Z',
        fill: PAPER,
        stroke: INK,
        strokeWidth: 1.2,
      },
      // Irises + pupils
      {
        d: 'M 43 32.5 A 1.7 1.7 0 1 1 42.9 32.5 Z M 58 32.5 A 1.7 1.7 0 1 1 57.9 32.5 Z',
        fill: INK,
      },
      // Eye catchlights
      {
        d: 'M 42.6 33.1 A 0.45 0.45 0 1 1 42.5 33.1 Z M 57.6 33.1 A 0.45 0.45 0 1 1 57.5 33.1 Z',
        fill: PAPER,
      },
      // Nose bridge + nostrils + shadow under nose tip
      {
        d: 'M 50 32 L 49 43 L 52 44 M 47.5 43.5 C 48.5 44.8 52.5 44.8 53.5 43.5',
        fill: 'none',
        stroke: INK,
        strokeWidth: 1.2,
      },
      {
        d: 'M 50 33 L 52 43 L 49.5 44 Z',
        fill: MID_GRAY,
        opacity: 0.45,
      },
      // Upper lip (darker) & lower lip shadow
      {
        d: 'M 45 50 C 47.5 48.5 52.5 48.5 55 50 C 52.5 51 47.5 51 45 50 Z',
        fill: CHARCOAL,
        stroke: INK,
        strokeWidth: 0.9,
      },
      {
        d: 'M 46.5 51.5 C 49 53.2 51.5 53.2 53.5 51.5',
        fill: 'none',
        stroke: INK,
        strokeWidth: 1.1,
      },
    ],
  },

  // Extreme Close-Up Human Eyes (cinematic macro framing)
  {
    id: 'human-ecu-eyes',
    name: 'ECU Eyes',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 520,
    defaultHeight: 280,
    paths: [
      'M 12 48 C 22 36 36 36 44 48 C 36 58 22 58 12 48 Z M 56 48 C 64 36 78 36 88 48 C 78 58 64 58 56 48 Z',
    ],
    elements: [
      // Skin tonal backdrop + bridge of nose shadow
      {
        d: 'M 0 12 L 100 12 L 100 88 L 0 88 Z',
        fill: PAPER,
      },
      {
        d: 'M 45 28 C 48 45 48 68 44 88 L 57 88 C 54 68 54 45 56 28 Z',
        fill: WASH_GRAY,
        opacity: 0.55,
      },
      // Brow bone & eyelid socket shading
      {
        d: 'M 6 32 C 18 22 36 22 45 34 L 42 40 C 33 32 20 32 8 39 Z',
        fill: WASH_GRAY,
        opacity: 0.7,
      },
      {
        d: 'M 94 32 C 82 22 64 22 55 34 L 58 40 C 67 32 80 32 92 39 Z',
        fill: WASH_GRAY,
        opacity: 0.7,
      },
      // Expressive eyebrows with stroke texture
      {
        d: 'M 6 28 C 18 19 35 20 44 29 C 35 24 20 24 7 32 Z',
        fill: INK,
      },
      {
        d: 'M 94 28 C 82 19 65 20 56 29 C 65 24 80 24 93 32 Z',
        fill: INK,
      },
      // Left & Right Sclera
      {
        d: 'M 11 49 C 20 37 36 37 43 49 C 36 59 20 59 11 49 Z',
        fill: '#ffffff',
        stroke: INK,
        strokeWidth: 2,
      },
      {
        d: 'M 57 49 C 64 37 80 37 89 49 C 80 59 64 59 57 49 Z',
        fill: '#ffffff',
        stroke: INK,
        strokeWidth: 2,
      },
      // Upper lid crease lines
      {
        d: 'M 12 42 C 21 32 35 32 42 42 M 58 42 C 65 32 79 32 88 42',
        fill: 'none',
        stroke: INK,
        strokeWidth: 1.2,
      },
      // Lower lid shadows
      {
        d: 'M 14 58 C 22 63 34 63 41 58 M 59 58 C 66 63 78 63 86 58',
        fill: 'none',
        stroke: MID_GRAY,
        strokeWidth: 1.1,
      },
      // Iris outer rings
      {
        d: 'M 27 40 A 8.5 8.5 0 1 1 26.9 40 Z M 73 40 A 8.5 8.5 0 1 1 72.9 40 Z',
        fill: CHARCOAL,
        stroke: INK,
        strokeWidth: 1.4,
      },
      // Pupils
      {
        d: 'M 27 44 A 4.2 4.2 0 1 1 26.9 44 Z M 73 44 A 4.2 4.2 0 1 1 72.9 44 Z',
        fill: INK,
      },
      // Specular catchlights
      {
        d: 'M 24.5 44 A 1.7 1.7 0 1 1 24.4 44 Z M 70.5 44 A 1.7 1.7 0 1 1 70.4 44 Z',
        fill: '#ffffff',
      },
      // Upper eyelashes accent
      {
        d: 'M 10 48 L 7 44 M 15 44 L 13 39 M 21 41 L 20 36 M 89 48 L 93 44 M 85 44 L 87 39 M 79 41 L 80 36',
        fill: 'none',
        stroke: INK,
        strokeWidth: 1.3,
      },
    ],
  },

  // Realistic Hand Reaching / Gripping
  {
    id: 'human-hand',
    name: 'Hand Detail',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 260,
    defaultHeight: 240,
    paths: [
      'M 10 74 L 34 62 C 42 55 52 50 64 46 L 80 44 C 84 44 86 48 83 51 L 68 55 L 86 58 C 89 59 90 64 85 65 L 66 65 L 80 71 C 83 73 82 77 77 77 L 56 74 L 40 84 L 14 92 Z',
    ],
    elements: [
      // Coat sleeve cuff
      {
        d: 'M 4 72 L 28 60 L 36 86 L 8 95 Z',
        fill: CHARCOAL,
        stroke: INK,
        strokeWidth: 1.8,
      },
      // Shirt cuff edge
      {
        d: 'M 26 62 L 33 59 L 40 82 L 33 85 Z',
        fill: PAPER,
        stroke: INK,
        strokeWidth: 1.4,
      },
      // Anatomical hand + fingers
      {
        d: 'M 32 61 C 40 53 49 48 59 45 L 77 38 C 81 37 83 41 80 44 L 65 50 L 85 49 C 89 49 90 54 85 56 L 64 58 L 82 62 C 85 63 85 68 80 68 L 62 66 L 75 72 C 77 74 75 78 70 77 L 49 74 C 43 79 38 82 35 82 Z',
        fill: PAPER,
        stroke: INK,
        strokeWidth: 1.7,
      },
      // Lower palm & underside finger shading
      {
        d: 'M 36 74 C 44 71 54 69 66 71 L 72 76 L 51 74 L 38 81 Z',
        fill: WASH_GRAY,
        opacity: 0.7,
      },
      // Knuckle creases & fingernail lines
      {
        d: 'M 48 53 L 52 58 M 56 49 L 60 54 M 74 40 C 76 39 78 40 78 42 M 81 51 C 83 50 85 51 85 53 M 78 63 C 80 63 82 64 81 66',
        fill: 'none',
        stroke: INK,
        strokeWidth: 1.1,
      },
    ],
  },

  // Full-Body Standing Figure (realistic trench-coat proportions + head/face)
  {
    id: 'human-standing',
    name: 'Standing',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 150,
    defaultHeight: 280,
    paths: [
      'M 50 7 A 7 8 0 1 1 49.9 7 Z M 35 27 C 35 22 65 22 65 27 L 70 68 L 62 68 L 59 93 L 52 93 L 50 69 L 48 93 L 41 93 L 38 68 L 30 68 Z',
    ],
    elements: [
      // Ground shadow
      { d: 'M 34 94 C 42 91 60 91 68 95 C 60 97 42 97 34 94 Z', fill: WASH_GRAY, opacity: 0.7 },
      // Legs & shoes
      { d: 'M 41 66 L 42 92 L 38 94 L 47 94 L 48 66 Z M 52 66 L 53 94 L 62 94 L 58 92 L 59 66 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.3 },
      // Trench coat body
      { d: 'M 36 25 C 42 22 58 22 64 25 L 70 50 L 65 52 L 62 40 L 65 69 L 35 69 L 38 40 L 35 52 L 30 50 Z', fill: PAPER, stroke: INK, strokeWidth: 1.6 },
      // Coat shadow half + belt + lapels
      { d: 'M 51 24 L 64 25 L 65 69 L 51 69 Z', fill: WASH_GRAY, opacity: 0.55 },
      { d: 'M 37 46 L 63 46 L 63 49 L 37 49 Z', fill: CHARCOAL },
      { d: 'M 43 24 L 50 36 L 57 24 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.1 },
      // Neck + head + hair + face features
      { d: 'M 47 18 L 47 24 L 53 24 L 53 18 Z', fill: WASH_GRAY },
      { d: 'M 44 12 C 44 6 56 6 56 12 C 56 17 53 20 50 20 C 47 20 44 17 44 12 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
      { d: 'M 44 11 C 44 5 56 5 56 11 C 53 8 47 8 44 11 Z', fill: INK },
      { d: 'M 46.5 13 L 48.5 13 M 51.5 13 L 53.5 13 M 50 13.5 L 50 15.5 M 48 17.5 L 52 17.5', fill: 'none', stroke: INK, strokeWidth: 0.9 },
    ],
  },

  // Sitting Figure
  {
    id: 'human-sitting',
    name: 'Sitting',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 190,
    defaultHeight: 230,
    paths: [
      'M 42 12 A 8 8 0 1 1 41.9 12 Z M 28 28 L 52 28 L 56 56 L 76 58 L 74 92 L 65 92 L 66 67 L 34 65 Z',
    ],
    elements: [
      { d: 'M 30 92 L 78 92 L 74 96 L 30 96 Z', fill: WASH_GRAY, opacity: 0.65 },
      // Coat / torso seated 3/4
      { d: 'M 28 31 C 30 24 50 24 53 31 L 56 55 L 75 57 C 79 58 80 62 78 68 L 74 92 L 66 92 L 68 67 L 36 65 C 29 64 26 57 26 49 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.6 },
      // Forearm & hand resting forward
      { d: 'M 46 36 L 66 49 L 63 54 L 44 44 Z', fill: PAPER, stroke: INK, strokeWidth: 1.3 },
      // Head with hair & profile nose/eye/chin
      { d: 'M 37 15 C 37 8 49 8 50 15 C 50 21 47 24 43 24 C 39 24 37 21 37 15 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
      { d: 'M 35 16 C 35 7 49 6 50 13 C 45 10 39 12 38 19 Z', fill: INK },
      { d: 'M 44 15 L 47 15 M 48 16 L 49 18 L 47 19 M 45 21 L 47 21', fill: 'none', stroke: INK, strokeWidth: 1 },
    ],
  },

  // Walking Figure
  {
    id: 'human-walking',
    name: 'Walking',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 170,
    defaultHeight: 260,
    paths: [
      'M 52 8 A 8 8 0 1 1 51.9 8 Z M 38 25 L 62 25 L 72 52 L 58 55 L 72 91 L 62 93 L 49 62 L 36 92 L 27 89 L 41 53 L 26 50 Z',
    ],
    elements: [
      { d: 'M 25 92 C 40 89 62 89 75 93 C 62 96 38 96 25 92 Z', fill: WASH_GRAY, opacity: 0.7 },
      // Striding legs
      { d: 'M 43 60 L 30 90 L 37 92 L 51 62 L 62 92 L 70 90 L 57 58 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.4 },
      // Trench coat swept back in stride
      { d: 'M 39 25 C 45 22 58 23 62 28 L 73 48 L 67 52 L 59 38 L 61 65 L 35 66 L 40 38 L 30 53 L 24 49 Z', fill: PAPER, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 51 24 L 62 28 L 61 65 L 48 65 Z', fill: WASH_GRAY, opacity: 0.6 },
      // Head & face profile
      { d: 'M 45 12 C 45 6 58 6 58 12 C 58 17 55 21 51 21 C 47 21 45 17 45 12 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
      { d: 'M 44 13 C 44 5 57 5 58 11 C 53 8 47 10 46 16 Z', fill: INK },
      { d: 'M 52 13 L 55 13 M 56 14 L 58 16 L 55 17', fill: 'none', stroke: INK, strokeWidth: 1 },
    ],
  },

  // Running Figure
  {
    id: 'human-running',
    name: 'Running',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 190,
    defaultHeight: 240,
    paths: [
      'M 64 11 A 8 8 0 1 1 63.9 11 Z M 46 25 L 68 29 L 82 44 L 57 55 L 77 73 L 70 92 L 47 63 L 31 82 L 18 76 L 42 50 L 26 42 Z',
    ],
    elements: [
      { d: 'M 18 90 C 35 87 60 88 78 92 C 60 95 32 95 18 90 Z', fill: WASH_GRAY, opacity: 0.65 },
      { d: 'M 46 26 L 67 30 L 82 44 L 76 50 L 63 39 L 56 54 L 77 73 L 71 91 L 62 88 L 65 75 L 48 63 L 32 82 L 18 76 L 23 68 L 32 72 L 43 52 L 46 36 L 28 43 L 25 36 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 57 14 C 57 8 69 8 70 14 C 70 20 67 23 63 23 C 59 23 57 20 57 14 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
      { d: 'M 56 14 C 56 7 69 7 70 13 C 64 10 59 12 58 17 Z', fill: INK },
    ],
  },

  // Detailed Props & Environments (Monochrome)
  {
    id: 'prop-door',
    name: 'Door',
    category: 'props',
    defaultLayer: 'background',
    viewBoxSize: 100,
    defaultWidth: 150,
    defaultHeight: 260,
    paths: ['M 22 8 L 78 8 L 78 94 L 22 94 Z'],
    elements: [
      { d: 'M 18 5 L 82 5 L 82 95 L 76 95 L 76 11 L 24 11 L 24 95 L 18 95 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 24 11 L 76 11 L 76 94 L 24 94 Z', fill: PAPER, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 32 18 L 68 18 L 68 47 L 32 47 Z M 32 54 L 68 54 L 68 86 L 32 86 Z', fill: WASH_GRAY, opacity: 0.45, stroke: INK, strokeWidth: 1.2 },
      { d: 'M 62 49 L 69 49 L 69 57 L 62 57 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1 },
      { d: 'M 65.5 52 A 2.5 2.5 0 1 1 65.4 52 Z', fill: INK },
    ],
  },
  {
    id: 'prop-window',
    name: 'Window',
    category: 'props',
    defaultLayer: 'background',
    viewBoxSize: 100,
    defaultWidth: 180,
    defaultHeight: 150,
    paths: ['M 12 16 L 88 16 L 88 82 L 12 82 Z'],
    elements: [
      { d: 'M 12 16 L 88 16 L 88 82 L 12 82 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 18 22 L 47 22 L 47 46 L 18 46 Z M 53 22 L 82 22 L 82 46 L 53 46 Z M 18 52 L 47 52 L 47 76 L 18 76 Z M 53 52 L 82 52 L 82 76 L 53 76 Z', fill: PAPER, stroke: INK, strokeWidth: 1.2 },
      { d: 'M 22 25 L 43 43 L 36 43 L 22 30 Z M 57 25 L 78 43 L 71 43 L 57 30 Z', fill: WASH_GRAY, opacity: 0.4 },
      { d: 'M 8 82 L 92 82 L 92 88 L 8 88 Z', fill: MID_GRAY, stroke: INK, strokeWidth: 1.4 },
    ],
  },
  {
    id: 'prop-table',
    name: 'Table',
    category: 'props',
    defaultLayer: 'background',
    viewBoxSize: 100,
    defaultWidth: 260,
    defaultHeight: 150,
    paths: ['M 10 34 L 90 34 L 84 44 L 16 44 Z'],
    elements: [
      { d: 'M 10 34 L 90 34 L 84 44 L 16 44 Z', fill: WASH_GRAY, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 16 44 L 84 44 L 84 48 L 16 48 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.2 },
      { d: 'M 18 48 L 24 48 L 24 86 L 18 86 Z M 76 48 L 82 48 L 82 86 L 76 86 Z M 30 48 L 35 48 L 35 74 L 30 74 Z M 65 48 L 70 48 L 70 74 L 65 74 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.2 },
    ],
  },
  {
    id: 'prop-chair',
    name: 'Chair',
    category: 'props',
    defaultLayer: 'background',
    viewBoxSize: 100,
    defaultWidth: 120,
    defaultHeight: 170,
    paths: ['M 26 16 L 34 16 L 34 54 L 72 54 L 72 62 L 26 62 Z'],
    elements: [
      { d: 'M 26 16 L 34 16 L 34 54 L 72 54 L 72 62 L 26 62 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 28 62 L 34 62 L 34 90 L 28 90 Z M 64 62 L 70 62 L 70 90 L 64 90 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.3 },
    ],
  },
  {
    id: 'prop-car',
    name: 'Car',
    category: 'props',
    defaultLayer: 'background',
    viewBoxSize: 100,
    defaultWidth: 320,
    defaultHeight: 160,
    paths: ['M 8 56 L 16 42 L 32 30 L 64 30 L 78 44 L 92 48 L 94 64 L 8 64 Z'],
    elements: [
      { d: 'M 6 65 L 95 65 L 90 69 L 10 69 Z', fill: WASH_GRAY, opacity: 0.7 },
      { d: 'M 8 56 L 16 42 L 32 30 L 64 30 L 78 44 L 92 48 L 94 64 L 8 64 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 34 35 L 48 35 L 48 46 L 24 46 Z M 52 35 L 62 35 L 73 46 L 52 46 Z', fill: PAPER, stroke: INK, strokeWidth: 1.2 },
      { d: 'M 27 56 A 8 8 0 1 0 27.1 56 Z M 73 56 A 8 8 0 1 0 73.1 56 Z', fill: INK, stroke: PAPER, strokeWidth: 1.8 },
    ],
  },
  {
    id: 'prop-tree',
    name: 'Tree',
    category: 'props',
    defaultLayer: 'background',
    viewBoxSize: 100,
    defaultWidth: 200,
    defaultHeight: 250,
    paths: ['M 50 10 C 32 10 22 22 24 36 C 14 40 12 56 24 62 L 44 63 L 44 92 L 56 92 L 56 63 L 80 58 C 88 50 84 36 74 34 Z'],
    elements: [
      { d: 'M 44 58 L 44 92 L 56 92 L 56 58 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.4 },
      { d: 'M 50 10 C 32 10 22 22 24 36 C 14 40 12 56 24 62 C 33 66 67 66 80 58 C 88 50 84 36 74 34 C 76 20 66 10 50 10 Z', fill: WASH_GRAY, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 54 14 C 66 16 74 26 73 36 C 82 40 83 52 75 58 C 64 63 50 61 48 54 C 55 46 58 28 54 14 Z', fill: MID_GRAY, opacity: 0.65 },
    ],
  },
  {
    id: 'prop-building',
    name: 'Building',
    category: 'props',
    defaultLayer: 'background',
    viewBoxSize: 100,
    defaultWidth: 260,
    defaultHeight: 260,
    paths: ['M 18 14 L 62 14 L 62 92 L 18 92 Z M 62 34 L 84 34 L 84 92 L 62 92 Z'],
    elements: [
      { d: 'M 18 14 L 62 14 L 62 92 L 18 92 Z', fill: WASH_GRAY, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 62 34 L 84 34 L 84 92 L 62 92 Z', fill: MID_GRAY, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 26 24 L 36 24 L 36 34 L 26 34 Z M 44 24 L 54 24 L 54 34 L 44 34 Z M 26 42 L 36 42 L 36 52 L 26 52 Z M 44 42 L 54 42 L 54 52 L 44 52 Z M 26 60 L 36 60 L 36 70 L 26 70 Z M 44 60 L 54 60 L 54 70 L 44 70 Z M 68 44 L 78 44 L 78 54 L 68 54 Z M 68 62 L 78 62 L 78 72 L 68 72 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1 },
    ],
  },
  {
    id: 'prop-camera',
    name: 'Camera',
    category: 'props',
    defaultLayer: 'annotations',
    viewBoxSize: 100,
    defaultWidth: 130,
    defaultHeight: 110,
    paths: ['M 14 34 L 64 34 L 64 68 L 14 68 Z M 64 42 L 86 30 L 86 72 L 64 60 Z'],
    elements: [
      { d: 'M 14 34 L 64 34 L 64 68 L 14 68 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 64 42 L 86 30 L 86 72 L 64 60 Z', fill: MID_GRAY, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 26 22 A 10 10 0 1 1 25.9 22 Z M 48 22 A 10 10 0 1 1 47.9 22 Z', fill: INK },
      { d: 'M 39 68 L 24 90 L 31 90 L 39 74 L 47 90 L 54 90 Z', fill: CHARCOAL },
    ],
  },
  {
    id: 'prop-phone',
    name: 'Phone',
    category: 'props',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 110,
    defaultHeight: 160,
    paths: ['M 30 12 L 70 12 L 76 82 L 24 82 Z'],
    elements: [
      { d: 'M 30 12 L 70 12 C 74 12 76 14 76 18 L 76 82 C 76 86 74 88 70 88 L 30 88 C 26 88 24 86 24 82 L 24 18 C 24 14 26 12 30 12 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 30 22 L 70 22 L 70 74 L 30 74 Z', fill: PAPER, stroke: INK, strokeWidth: 1.2 },
      { d: 'M 46 80 L 54 80 L 54 83 L 46 83 Z', fill: WASH_GRAY },
    ],
  },
  ...EXTRA_CHARACTER_ASSETS,
];

export function getAssetDefinition(assetId: string): StoryboardAssetDef | undefined {
  return STORYBOARD_ASSETS.find((a) => a.id === assetId);
}
