import { describe, expect, it } from 'vitest';
import { SHOT_TYPES } from '../types';
import { getAssetDefinition } from '../utils/assetLibrary';
import {
  createCameraArrowForPreset,
  createCameraMoveBox,
  suggestAnnotationsForMovement,
} from '../utils/cameraAnnotations';
import { createSampleProject } from '../utils/seed';
import { generateRealisticComposition } from '../utils/shotCompositions';
import { buildTaperedStrokePolygon, smoothStrokePoints } from '../utils/strokeGeometry';

describe('drawing geometry, assets, and realistic B&W shot compositions', () => {
  it('smooths points and generates a closed tapered ribbon polygon', () => {
    const pts = smoothStrokePoints([10, 10, 50, 20, 90, 60], [0.3, 0.7, 0.9]);
    expect(pts.length).toBeGreaterThan(3);

    const poly = buildTaperedStrokePolygon([10, 10, 50, 20, 90, 60], 8, [0.3, 0.7, 0.9]);
    expect(poly.length).toBeGreaterThan(10);
    expect(poly.length % 2).toBe(0);
  });

  it('generates non-empty monochrome B&W compositions for every shot type including Close-Up, POV, ECU, Medium Wide, and Insert', () => {
    for (const shotType of SHOT_TYPES) {
      const drawing = generateRealisticComposition(shotType, '16:9', 'Dolly In');
      expect(drawing.backgroundColor).toBe('#f7f7f4');
      expect(drawing.shapes.length).toBeGreaterThan(0);
      expect(drawing.layers?.length).toBe(3);
    }

    const ecu = generateRealisticComposition('Extreme Close-Up', '2.39:1', 'Static');
    expect(ecu.shapes.some((s) => s.type === 'asset' && s.assetId === 'human-ecu-eyes')).toBe(true);

    const cu = generateRealisticComposition('Close-Up', '16:9', 'Static');
    expect(cu.shapes.some((s) => s.type === 'asset' && s.assetId === 'human-portrait')).toBe(true);

    const insert = generateRealisticComposition('Insert', '16:9', 'Static');
    expect(insert.shapes.some((s) => s.type === 'asset' && s.assetId === 'human-hand')).toBe(true);
  });

  it('gives every shot in THE LAST CALL sample project a B&W drawing frame', () => {
    const sample = createSampleProject();
    const allShots = sample.scenes.flatMap((sc) => sc.shots);
    expect(allShots.length).toBe(9);
    for (const shot of allShots) {
      expect(shot.drawing).toBeDefined();
      expect(shot.drawing!.shapes.length).toBeGreaterThan(0);
      expect(shot.drawing!.backgroundColor).toBe('#f7f7f4');
    }
  });

  it('creates camera arrows, camera move boxes, and movement suggestions', () => {
    const arrow = createCameraArrowForPreset('Pan Right', 1200, 675);
    expect(arrow.type).toBe('cameraArrow');
    expect(arrow.layerId).toBe('annotations');

    const box = createCameraMoveBox(1200, 675, 'in');
    expect(box.type).toBe('cameraBox');

    const dollySuggested = suggestAnnotationsForMovement('Dolly In', 1200, 675);
    expect(dollySuggested.length).toBe(1);
    expect(suggestAnnotationsForMovement('Static', 1200, 675).length).toBe(0);
  });

  it('includes detailed monochrome anatomical elements on portrait and eye assets', () => {
    const portrait = getAssetDefinition('human-portrait');
    expect(portrait).toBeDefined();
    expect(portrait!.elements.length).toBeGreaterThan(8);

    const eyes = getAssetDefinition('human-ecu-eyes');
    expect(eyes).toBeDefined();
    expect(eyes!.elements.length).toBeGreaterThan(8);
  });
});
