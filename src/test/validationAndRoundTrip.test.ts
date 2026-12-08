import { beforeEach, describe, expect, it } from 'vitest';
import { db, dexieProjectRepository } from '../db';
import { createSampleProject } from '../utils/seed';
import { validateProjectImport } from '../utils/validation';

describe('JSON schema validation and import/export round-trip', () => {
  beforeEach(async () => {
    await db.projects.clear();
    await db.images.clear();
  });

  it('rejects malformed import objects with specific messages', () => {
    const notObj = validateProjectImport('bad');
    expect(notObj.ok).toBe(false);

    const badFields = validateProjectImport({
      schemaVersion: 1,
      project: {
        id: 'p1',
        title: '   ',
        aspectRatio: '21:9',
        scenes: [
          {
            id: 's1',
            heading: 'Intro',
            intExt: 'OUTSIDE',
            shots: [
              {
                id: 'sh1',
                shotType: 'Super Close',
                angle: 'Sideways',
                movement: 'Teleport',
                duration: -5,
              },
            ],
          },
        ],
      },
    });

    expect(badFields.ok).toBe(false);
    if (!badFields.ok) {
      expect(badFields.errors.some((e) => e.includes('title'))).toBe(true);
      expect(badFields.errors.some((e) => e.includes('aspectRatio'))).toBe(true);
      expect(badFields.errors.some((e) => e.includes('intExt'))).toBe(true);
      expect(badFields.errors.some((e) => e.includes('shotType'))).toBe(true);
      expect(badFields.errors.some((e) => e.includes('angle'))).toBe(true);
      expect(badFields.errors.some((e) => e.includes('movement'))).toBe(true);
      expect(badFields.errors.some((e) => e.includes('duration'))).toBe(true);
    }
  });

  it('round-trips a project and embedded image through export -> delete -> validate -> import', async () => {
    const sample = createSampleProject();
    // Store a tiny synthetic image blob and link it to shot 1
    const blob = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });
    const storedImg = await dexieProjectRepository.saveImage(blob, 100, 56, 'image/png');
    sample.scenes[0]!.shots[0]!.imageId = storedImg.id;

    await dexieProjectRepository.saveProject(sample);

    // Export bundle
    const bundle = await dexieProjectRepository.exportProjectBundle(sample.id);
    expect(bundle.schemaVersion).toBe(1);
    expect(bundle.images?.[storedImg.id]).toMatch(/^data:image\//);

    // Delete original project and verify clean removal
    await dexieProjectRepository.deleteProject(sample.id);
    expect(await dexieProjectRepository.getProject(sample.id)).toBeUndefined();
    expect(await dexieProjectRepository.getImage(storedImg.id)).toBeUndefined();

    // Validate JSON string round-trip
    const parsed: unknown = JSON.parse(JSON.stringify(bundle));
    const validation = validateProjectImport(parsed);
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;

    // Import back into Dexie
    const restored = await dexieProjectRepository.importProjectBundle(validation.bundle, 'new');
    expect(restored.title).toBe(sample.title);
    expect(restored.scenes.length).toBe(sample.scenes.length);
    expect(restored.scenes[0]!.shots.length).toBe(sample.scenes[0]!.shots.length);

    const restoredImgId = restored.scenes[0]!.shots[0]!.imageId;
    expect(restoredImgId).toBeTruthy();
    const restoredImg = await dexieProjectRepository.getImage(restoredImgId!);
    expect(restoredImg).toBeDefined();
  });
});

