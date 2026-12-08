import { describe, expect, it } from 'vitest';
import {
  createEmptyScene,
  createEmptyShot,
  renumberProject,
  reorderArray,
  reorderScenesInProject,
  reorderShotsInScene,
} from '../utils/projectHelpers';
import { createSampleProject } from '../utils/seed';

describe('reorder and renumbering utilities', () => {
  it('reorders array items cleanly and leaves input immutable', () => {
    const original = ['a', 'b', 'c', 'd'];
    const moved = reorderArray(original, 1, 3);
    expect(moved).toEqual(['a', 'c', 'd', 'b']);
    expect(original).toEqual(['a', 'b', 'c', 'd']);
  });

  it('returns shallow copy for out-of-bounds or identical indices', () => {
    const items = [1, 2, 3];
    expect(reorderArray(items, 1, 1)).toEqual([1, 2, 3]);
    expect(reorderArray(items, -1, 2)).toEqual([1, 2, 3]);
    expect(reorderArray(items, 0, 9)).toEqual([1, 2, 3]);
  });

  it('derives scene and shot numbers strictly from array order', () => {
    const sample = createSampleProject();
    sample.scenes[0]!.number = 99;
    sample.scenes[1]!.number = 42;
    sample.scenes[0]!.shots[0]!.number = 500;
    sample.scenes[0]!.shots[1]!.number = 1;

    const normalized = renumberProject(sample);
    expect(normalized.scenes.map((s) => s.number)).toEqual([1, 2, 3]);
    expect(normalized.scenes[0]!.shots.map((sh) => sh.number)).toEqual([1, 2, 3]);
  });

  it('reorders scenes and renumbers them 1..N', () => {
    const sample = createSampleProject();
    const firstId = sample.scenes[0]!.id;
    const secondId = sample.scenes[1]!.id;
    const thirdId = sample.scenes[2]!.id;

    const reordered = reorderScenesInProject(sample, 0, 2);
    expect(reordered.scenes.map((s) => s.id)).toEqual([secondId, thirdId, firstId]);
    expect(reordered.scenes.map((s) => s.number)).toEqual([1, 2, 3]);
  });

  it('reorders shots inside a scene and renumbers shots 1..N', () => {
    const proj = createSampleProject();
    const s1 = createEmptyScene(1, {
      shots: [
        createEmptyShot(1, undefined, { action: 'First' }),
        createEmptyShot(2, undefined, { action: 'Second' }),
        createEmptyShot(3, undefined, { action: 'Third' }),
      ],
    });
    proj.scenes = [s1];

    const updated = reorderShotsInScene(proj, s1.id, 2, 0);
    expect(updated.scenes[0]!.shots.map((sh) => sh.action)).toEqual([
      'Third',
      'First',
      'Second',
    ]);
    expect(updated.scenes[0]!.shots.map((sh) => sh.number)).toEqual([1, 2, 3]);
  });

  it('builds THE LAST CALL sample project with 3 scenes and diverse cinematic coverage', () => {
    const sample = createSampleProject();
    expect(sample.title).toBe('THE LAST CALL');
    expect(sample.scenes.length).toBe(3);
    const allShots = sample.scenes.flatMap((sc) => sc.shots);
    const shotTypes = new Set(allShots.map((sh) => sh.shotType));
    expect(shotTypes.has('Wide')).toBe(true);
    expect(shotTypes.has('Medium')).toBe(true);
    expect(shotTypes.has('Close-Up')).toBe(true);
    expect(shotTypes.has('POV')).toBe(true);
    expect(shotTypes.has('Over-the-Shoulder')).toBe(true);
    expect(allShots.some((sh) => sh.dialogue.trim().length > 0)).toBe(true);
    expect(allShots.some((sh) => sh.sound.trim().length > 0)).toBe(true);
    expect(allShots.some((sh) => sh.notes.trim().length > 0)).toBe(true);
  });

  it('handles 25 scenes and 125 shots renumbering and reordering quickly', () => {
    const base = createSampleProject();
    base.scenes = Array.from({ length: 25 }, (_, sIdx) =>
      createEmptyScene(sIdx + 1, {
        heading: `SCENE ${sIdx + 1}`,
        shots: Array.from({ length: 5 }, (__, shIdx) =>
          createEmptyShot(shIdx + 1, undefined, { action: `S${sIdx + 1}-Shot${shIdx + 1}` }),
        ),
      }),
    );

    const start = performance.now();
    const reordered = reorderShotsInScene(base, base.scenes[10]!.id, 0, 4);
    const elapsed = performance.now() - start;

    expect(reordered.scenes.length).toBe(25);
    expect(reordered.scenes[10]!.shots[4]!.action).toBe('S11-Shot1');
    expect(reordered.scenes[10]!.shots.map((s) => s.number)).toEqual([1, 2, 3, 4, 5]);
    expect(elapsed).toBeLessThan(100);
  });
});
