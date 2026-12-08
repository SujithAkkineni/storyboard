import type { StoryboardAssetDef } from './assetLibrary';

const INK = '#111214';
const CHARCOAL = '#363940';
const MID_GRAY = '#7b808b';
const WASH_GRAY = '#c4c7ce';
const PAPER = '#f7f7f4';

export const EXTRA_CHARACTER_ASSETS: StoryboardAssetDef[] = [
  {
    id: 'human-ots',
    name: 'OTS Pair',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 420,
    defaultHeight: 280,
    paths: ['M 6 98 C 8 62 24 54 34 62 L 42 98 Z M 68 24 A 10 10 0 1 1 67.9 24 Z'],
    elements: [
      // Foreground OTS shoulder + back of head (left)
      { d: 'M 4 98 C 6 60 22 50 38 62 L 46 98 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.8 },
      { d: 'M 10 42 C 10 22 28 18 32 36 C 34 48 28 58 20 58 C 13 58 10 50 10 42 Z', fill: INK },
      // Facing subject (right)
      { d: 'M 54 98 C 56 72 64 66 74 66 C 84 66 92 72 94 98 Z', fill: WASH_GRAY, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 64 38 C 64 26 70 22 76 22 C 82 22 87 27 87 38 C 87 47 82 55 76 57 C 70 55 64 47 64 38 Z', fill: PAPER, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 63 36 C 64 20 88 20 88 36 C 84 28 68 28 63 36 Z', fill: INK },
      { d: 'M 69 37 L 72 37 M 78 37 L 81 37 M 75 38 L 75 44 M 72 48 L 78 48', fill: 'none', stroke: INK, strokeWidth: 1.1 },
    ],
  },
  {
    id: 'human-crouching',
    name: 'Crouching',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 190,
    defaultHeight: 200,
    paths: ['M 36 42 L 64 42 L 74 74 L 56 88 L 28 88 Z'],
    elements: [
      { d: 'M 20 90 C 38 87 64 87 80 92 C 62 96 36 96 20 90 Z', fill: WASH_GRAY, opacity: 0.7 },
      // Bent knees & crouched torso
      { d: 'M 28 46 C 34 38 54 38 60 48 L 74 64 C 78 69 75 76 68 78 L 56 88 L 46 88 L 52 72 L 36 74 L 30 90 L 22 89 L 26 62 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 52 49 L 68 62 L 63 66 L 48 56 Z', fill: PAPER, stroke: INK, strokeWidth: 1.2 },
      // Head + hair + face
      { d: 'M 48 25 C 48 18 60 18 61 25 C 61 32 58 36 54 36 C 50 36 48 32 48 25 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
      { d: 'M 47 25 C 47 17 61 17 61 24 C 55 21 50 23 48 29 Z', fill: INK },
      { d: 'M 55 26 L 58 26 M 58 28 L 59 30 L 56 31', fill: 'none', stroke: INK, strokeWidth: 1 },
    ],
  },
  {
    id: 'human-pointing',
    name: 'Pointing',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 210,
    defaultHeight: 250,
    paths: ['M 34 26 L 56 26 L 88 32 L 88 38 L 56 42 L 58 92 L 34 92 Z'],
    elements: [
      { d: 'M 26 93 C 38 90 54 90 64 94 C 52 96 36 96 26 93 Z', fill: WASH_GRAY, opacity: 0.7 },
      { d: 'M 36 64 L 36 92 L 44 92 L 45 64 Z M 48 64 L 50 92 L 58 92 L 56 64 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.3 },
      { d: 'M 32 27 C 38 23 52 23 57 28 L 58 66 L 32 66 L 26 52 L 32 36 Z', fill: PAPER, stroke: INK, strokeWidth: 1.6 },
      // Extended pointing arm & hand
      { d: 'M 54 29 L 82 32 L 92 34 L 91 37 L 82 37 L 54 38 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
      // Head
      { d: 'M 39 13 C 39 7 51 7 52 13 C 52 19 49 22 45 22 C 41 22 39 19 39 13 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
      { d: 'M 38 14 C 38 6 51 6 52 12 C 46 9 41 11 40 16 Z', fill: INK },
      { d: 'M 46 14 L 49 14 M 49 16 L 51 17 L 48 18', fill: 'none', stroke: INK, strokeWidth: 1 },
    ],
  },
  {
    id: 'human-phone-call',
    name: 'Phone Call',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 260,
    defaultHeight: 260,
    paths: ['M 28 96 C 30 72 40 66 52 66 C 64 66 74 74 76 96 Z'],
    elements: [
      { d: 'M 18 98 C 20 74 34 68 50 68 C 66 68 80 76 82 98 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.7 },
      // Head & neck
      { d: 'M 42 54 L 42 70 L 56 70 L 56 54 Z', fill: WASH_GRAY },
      { d: 'M 36 33 C 36 18 44 13 52 13 C 60 13 65 20 65 33 C 65 44 60 54 51 57 C 42 54 36 44 36 33 Z', fill: PAPER, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 34 33 C 33 16 44 10 55 12 C 63 14 67 22 66 32 C 60 23 43 23 34 33 Z', fill: INK },
      // Eyes, nose, speaking mouth
      { d: 'M 41 32 L 46 32 M 54 32 L 59 32 M 50 33 L 49 42 L 52 43 M 46 49 C 49 51 53 51 55 49', fill: 'none', stroke: INK, strokeWidth: 1.3 },
      // Hand holding phone pressed to ear
      { d: 'M 63 28 L 70 28 L 72 52 L 64 53 Z', fill: INK, stroke: PAPER, strokeWidth: 1 },
      { d: 'M 66 44 C 72 46 75 56 72 68 L 62 72 L 60 52 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
    ],
  },
  {
    id: 'human-looking-up',
    name: 'Looking Up',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 280,
    defaultHeight: 280,
    paths: ['M 24 98 L 76 98 L 62 60 C 66 48 64 26 48 22 C 34 22 32 42 38 58 Z'],
    elements: [
      { d: 'M 18 98 C 22 76 34 68 50 68 C 66 68 78 76 82 98 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.7 },
      // Exposed stretched neck & upturned jawline
      { d: 'M 40 52 L 38 72 L 58 72 L 56 50 Z', fill: WASH_GRAY, stroke: INK, strokeWidth: 1.3 },
      { d: 'M 34 32 C 34 17 44 10 55 12 C 64 14 68 24 66 36 C 63 46 55 52 45 50 C 37 48 34 40 34 32 Z', fill: PAPER, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 33 34 C 31 18 42 10 54 11 C 46 15 41 24 39 36 Z', fill: INK },
      // Upward angled brows, eyes, nose, lips
      { d: 'M 43 23 L 48 21 M 55 21 L 60 22 M 44 26 C 46 24 48 24 49 26 M 55 25 C 57 23 59 23 60 25 M 53 26 L 56 35 L 52 37 M 48 42 L 55 41', fill: 'none', stroke: INK, strokeWidth: 1.3 },
    ],
  },
  {
    id: 'human-looking-down',
    name: 'Looking Down',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 280,
    defaultHeight: 280,
    paths: ['M 20 98 L 80 98 L 64 62 C 66 44 62 24 50 22 C 38 22 34 40 38 60 Z'],
    elements: [
      { d: 'M 18 98 C 20 75 33 68 50 68 C 67 68 80 75 82 98 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.7 },
      { d: 'M 34 34 C 34 18 42 12 51 12 C 60 12 67 19 67 35 C 67 48 59 58 50 60 C 41 58 34 48 34 34 Z', fill: PAPER, stroke: INK, strokeWidth: 1.6 },
      // Top-heavy hair & forehead shadow from downward tilt
      { d: 'M 33 30 C 34 14 44 10 54 11 C 63 13 67 21 67 31 C 59 24 43 24 33 30 Z', fill: INK },
      { d: 'M 36 42 C 44 50 56 50 64 42 L 60 54 C 53 59 46 59 40 54 Z', fill: WASH_GRAY, opacity: 0.65 },
      // Downcast eyelids, nose bridge downward, subdued mouth
      { d: 'M 40 38 C 43 40 46 40 48 38 M 53 38 C 56 40 59 40 61 38 M 50 36 L 50 48 M 46 53 L 54 53', fill: 'none', stroke: INK, strokeWidth: 1.4 },
    ],
  },
  {
    id: 'human-two-shot',
    name: 'Two-Person',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 420,
    defaultHeight: 260,
    paths: ['M 12 96 L 44 96 L 38 60 L 18 60 Z M 56 96 L 88 96 L 82 60 L 62 60 Z'],
    elements: [
      // Left character
      { d: 'M 10 96 C 12 72 20 65 30 65 C 40 65 46 72 48 96 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 20 38 C 20 26 26 21 31 21 C 37 21 41 27 41 38 C 41 47 36 55 30 56 C 24 55 20 47 20 38 Z', fill: PAPER, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 19 36 C 20 20 41 20 41 34 C 34 28 24 29 19 36 Z', fill: INK },
      { d: 'M 28 37 L 32 37 M 34 39 L 36 42 L 33 43 M 30 47 L 34 47', fill: 'none', stroke: INK, strokeWidth: 1.1 },
      // Right character
      { d: 'M 52 96 C 54 72 60 65 70 65 C 80 65 88 72 90 96 Z', fill: WASH_GRAY, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 59 38 C 59 27 63 21 69 21 C 74 21 80 26 80 38 C 80 47 76 55 70 56 C 64 55 59 47 59 38 Z', fill: PAPER, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 59 34 C 59 20 80 20 81 36 C 76 29 66 28 59 34 Z', fill: INK },
      { d: 'M 67 37 L 71 37 M 65 39 L 63 42 L 66 43 M 66 47 L 70 47', fill: 'none', stroke: INK, strokeWidth: 1.1 },
    ],
  },
  {
    id: 'human-profile',
    name: 'Side Profile',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 260,
    defaultHeight: 260,
    paths: ['M 24 98 L 76 98 L 62 66 L 62 46 L 72 40 L 62 20 L 34 22 Z'],
    elements: [
      { d: 'M 18 98 C 20 75 32 68 48 68 C 64 68 74 75 76 98 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.7 },
      { d: 'M 36 52 L 36 70 L 54 70 L 54 52 Z', fill: WASH_GRAY },
      // Profile skull + forehead + nose + lips + chin
      { d: 'M 32 34 C 32 16 44 10 56 13 C 62 15 64 23 64 30 L 71 40 L 65 43 L 66 48 L 63 50 L 64 56 C 60 60 50 61 42 56 C 35 51 32 43 32 34 Z', fill: PAPER, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 30 40 C 28 20 40 8 56 12 C 62 14 65 20 63 26 C 53 22 45 25 42 36 L 38 48 C 33 48 31 45 30 40 Z', fill: INK },
      { d: 'M 42 36 C 40 36 40 44 43 45 M 57 32 L 62 32', fill: 'none', stroke: INK, strokeWidth: 1.3 },
    ],
  },
  {
    id: 'human-arms-crossed',
    name: 'Arms Crossed',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 170,
    defaultHeight: 260,
    paths: ['M 34 26 L 66 26 L 64 92 L 36 92 Z'],
    elements: [
      { d: 'M 34 94 C 44 91 58 91 66 94 C 56 96 44 96 34 94 Z', fill: WASH_GRAY, opacity: 0.7 },
      { d: 'M 38 62 L 38 92 L 46 92 L 48 62 Z M 52 62 L 54 92 L 62 92 L 62 62 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.3 },
      { d: 'M 32 27 C 40 22 60 22 68 27 L 70 48 L 62 63 L 38 63 L 30 48 Z', fill: PAPER, stroke: INK, strokeWidth: 1.6 },
      // Folded arms across chest
      { d: 'M 30 39 L 64 44 L 62 52 L 30 47 Z M 70 39 L 36 45 L 38 53 L 70 47 Z', fill: WASH_GRAY, stroke: INK, strokeWidth: 1.3 },
      { d: 'M 44 13 C 44 7 56 7 56 13 C 56 19 53 22 50 22 C 47 22 44 19 44 13 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
      { d: 'M 43 13 C 43 6 56 6 56 12 C 51 9 46 10 43 13 Z', fill: INK },
    ],
  },
  {
    id: 'human-seated-desk',
    name: 'At Desk',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 260,
    defaultHeight: 220,
    paths: ['M 12 66 L 88 66 L 88 94 L 12 94 Z M 36 18 A 9 9 0 1 1 35.9 18 Z'],
    elements: [
      // Person behind desk
      { d: 'M 28 66 C 28 42 36 36 48 36 C 60 36 68 42 68 66 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.6 },
      { d: 'M 40 21 C 40 12 55 12 55 21 C 55 29 52 34 47 34 C 43 34 40 29 40 21 Z', fill: PAPER, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 39 21 C 39 10 56 10 56 20 C 50 16 44 17 39 21 Z', fill: INK },
      { d: 'M 44 22 L 46 22 M 49 22 L 51 22 M 47 24 L 47 27 M 45 30 L 50 30', fill: 'none', stroke: INK, strokeWidth: 1 },
      // Desk surface + monitor silhouette
      { d: 'M 8 66 L 92 66 L 92 73 L 8 73 Z', fill: WASH_GRAY, stroke: INK, strokeWidth: 1.5 },
      { d: 'M 14 73 L 86 73 L 86 94 L 14 94 Z', fill: MID_GRAY, opacity: 0.45, stroke: INK, strokeWidth: 1.2 },
      { d: 'M 64 42 L 88 42 L 88 65 L 64 65 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
    ],
  },
  {
    id: 'human-reaching',
    name: 'Reaching',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 230,
    defaultHeight: 240,
    paths: ['M 24 28 L 52 28 L 88 18 L 88 26 L 54 44 L 54 92 L 26 92 Z'],
    elements: [
      { d: 'M 28 64 L 26 92 L 34 92 L 39 64 Z M 42 64 L 48 92 L 56 92 L 50 64 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.3 },
      { d: 'M 24 30 C 30 24 46 24 52 30 L 52 65 L 24 65 Z', fill: PAPER, stroke: INK, strokeWidth: 1.6 },
      // Reaching arm angled forward/up
      { d: 'M 48 31 L 82 18 L 91 19 L 89 24 L 81 24 L 50 40 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
      { d: 'M 33 15 C 33 8 46 8 46 15 C 46 21 43 24 39 24 C 35 24 33 21 33 15 Z', fill: PAPER, stroke: INK, strokeWidth: 1.4 },
      { d: 'M 32 15 C 32 7 46 7 46 14 C 41 11 35 12 32 15 Z', fill: INK },
    ],
  },
  {
    id: 'human-doorway',
    name: 'Doorway Silhouette',
    category: 'figures',
    defaultLayer: 'characters',
    viewBoxSize: 100,
    defaultWidth: 200,
    defaultHeight: 260,
    paths: ['M 20 8 L 80 8 L 80 94 L 20 94 Z'],
    elements: [
      // Dark doorframe walls
      { d: 'M 10 4 L 90 4 L 90 95 L 74 95 L 74 14 L 26 14 L 26 95 L 10 95 Z', fill: CHARCOAL, stroke: INK, strokeWidth: 1.5 },
      // Backlit doorway rectangle
      { d: 'M 26 14 L 74 14 L 74 94 L 26 94 Z', fill: PAPER, stroke: INK, strokeWidth: 1.3 },
      // Rim-lit figure standing in doorway
      { d: 'M 44 30 C 44 24 56 24 56 30 C 56 35 53 38 50 38 C 47 38 44 35 44 30 Z M 38 42 C 44 39 56 39 62 42 L 64 72 L 58 72 L 56 93 L 51 93 L 50 72 L 49 93 L 44 93 L 42 72 L 36 72 Z', fill: INK },
    ],
  },
];
