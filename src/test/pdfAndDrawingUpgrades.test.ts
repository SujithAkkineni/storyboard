import { describe, expect, it } from 'vitest';
import {
  buildPdfPageTasks,
  collectScopedShots,
  parseDialogueLines,
} from '../features/export/pdfExport';
import { STORYBOARD_ASSETS } from '../utils/assetLibrary';
import { suggestAnnotationsForMovement } from '../utils/cameraAnnotations';
import { applyEnvironmentPresetToDrawing } from '../utils/environmentPresets';
import { createEmptyDrawing } from '../utils/projectHelpers';
import { createSampleProject } from '../utils/seed';
import { buildHatchSegments, buildWavyLinePoints } from '../utils/strokeGeometry';

describe('PDF pagination, dialogue formatting, and drawing upgrades', () => {
  it('never mixes shots from different scenes on the same PDF page', () => {
    const sample = createSampleProject();
    const entries = collectScopedShots(sample, { type: 'project' });
    const tasks = buildPdfPageTasks(entries, 6, false);

    expect(tasks.length).toBe(3);
    for (const task of tasks) {
      expect(task.kind).toBe('shots');
      const sceneIds = new Set(task.items.map((item) => item.scene.id));
      expect(sceneIds.size).toBe(1);
    }
  });

  it('collects only live shots after deletion and renumbers cleanly', () => {
    const sample = createSampleProject();
    const removedId = sample.scenes[0]!.shots[1]!.id;
    sample.scenes[0]!.shots.splice(1, 1);

    const entries = collectScopedShots(sample, { type: 'project' });
    expect(entries.length).toBe(8);
    expect(entries.some((e) => e.shot.id === removedId)).toBe(false);
    expect(entries[0]!.shot.number).toBe(1);
    expect(entries[1]!.shot.number).toBe(2);
  });

  it('parses dialogue lines with character name and spoken text without doubling quotes', () => {
    const parsed = parseDialogueLines('MARA: "Hello? Who is this?"\nCALLER (V.O.): ""Don’t turn around.""');
    expect(parsed).toEqual([
      { character: 'MARA', spoken: '"Hello? Who is this?"' },
      { character: 'CALLER (V.O.)', spoken: '"Don’t turn around."' },
    ]);
  });

  it('provides 19 character poses and 4 environment presets with perspective guides', () => {
    const figures = STORYBOARD_ASSETS.filter((a) => a.category === 'figures');
    expect(figures.length).toBeGreaterThanOrEqual(19);

    for (const preset of ['alley', 'corridor', 'room', 'street'] as const) {
      const base = createEmptyDrawing('16:9');
      const updated = applyEnvironmentPresetToDrawing(preset, base);
      expect(updated.shapes.length).toBeGreaterThan(3);
      expect(updated.guides.horizon).toBe(true);
      if (preset !== 'room') {
        expect(updated.guides.vanishingPoint).toBe(true);
      }
    }
  });

  it('generates hatching segments, wavy handheld arrows, and handheld suggestions', () => {
    const segs = buildHatchSegments([10, 10, 40, 40, 70, 70], 10, 10, -45);
    expect(segs.length).toBeGreaterThan(2);

    const wavyPts = buildWavyLinePoints(100, 200, 500, 200);
    expect(wavyPts.length).toBeGreaterThan(20);
    // Verify Y oscillates off 200
    const ys = wavyPts.filter((_, idx) => idx % 2 === 1);
    expect(Math.max(...ys)).toBeGreaterThan(203);
    expect(Math.min(...ys)).toBeLessThan(197);

    const suggested = suggestAnnotationsForMovement('Handheld', 1200, 675);
    expect(suggested.length).toBe(1);
    expect(suggested[0]!.type).toBe('cameraArrow');
    if (suggested[0]!.type === 'cameraArrow') {
      expect(suggested[0]!.wavy).toBe(true);
    }
  });
});
