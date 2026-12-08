import { describe, expect, it } from 'vitest';
import { createSampleProject } from '../utils/seed';
import { generateRealisticComposition } from '../utils/shotCompositions';
import {
  deriveGeneratorConfigFromShot,
  parseLensFocalLength,
} from '../utils/storyboardImageGenerator';

describe('storyboard image generator and angle-aware compositions', () => {
  it('parses lens focal lengths cleanly with sensible defaults', () => {
    expect(parseLensFocalLength('85mm')).toBe(85);
    expect(parseLensFocalLength('40mm Anamorphic')).toBe(40);
    expect(parseLensFocalLength('')).toBe(35);
  });

  it('derives environment, time of day, rain, pose, and lighting from shot and scene context', () => {
    const sample = createSampleProject();
    // Scene 1 Shot 1: EXT ALLEY / NIGHT / RAIN / Wide / Dolly In
    const alleyConfig = deriveGeneratorConfigFromShot(
      sample,
      sample.scenes[0]!,
      sample.scenes[0]!.shots[0]!,
    );
    expect(alleyConfig.environment).toBe('auto-alley');
    expect(alleyConfig.timeOfDay).toBe('night');
    expect(alleyConfig.style).toBe('noir-ink');
    expect(alleyConfig.rainAmount).toBeGreaterThan(0.5);
    expect(alleyConfig.showCameraOverlay).toBe(true);

    // Scene 2 Shot 3: Extreme Close-Up
    const ecuConfig = deriveGeneratorConfigFromShot(
      sample,
      sample.scenes[1]!,
      sample.scenes[1]!.shots[2]!,
    );
    expect(ecuConfig.poseAssetId).toBe('human-ecu-eyes');
    expect(ecuConfig.environment).toBe('room');
    expect(ecuConfig.lensMm).toBe(100);

    // Scene 3 Shot 2: Insert
    const insertConfig = deriveGeneratorConfigFromShot(
      sample,
      sample.scenes[2]!,
      sample.scenes[2]!.shots[1]!,
    );
    expect(insertConfig.poseAssetId).toBe('human-hand');
    expect(insertConfig.environment).toBe('corridor');
  });

  it('applies lightShadow and camera angle adjustments in Template Sketch compositions', () => {
    const lowWide = generateRealisticComposition('Wide', '16:9', 'Static', 'Low');
    expect(lowWide.shapes.some((s) => s.type === 'lightShadow')).toBe(true);

    const dutchCu = generateRealisticComposition('Close-Up', '16:9', 'Static', 'Dutch');
    const charShape = dutchCu.shapes.find((s) => s.layerId === 'characters');
    expect(charShape?.rotation).toBe(-6);
  });
});
