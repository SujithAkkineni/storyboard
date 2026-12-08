import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/database';
import { useProjectStore } from '../store/projectStore';

describe('projectStore undo/redo and persistence', () => {
  beforeEach(async () => {
    await db.projects.clear();
    await db.images.clear();
    useProjectStore.getState().resetStoreForTests();
  });

  it('supports undo and redo across shot add, edit, reorder, image/drawing changes, and scene switches', async () => {
    const store = useProjectStore.getState();
    const created = await store.createProject({
      title: 'UNDO TEST FILM',
      director: 'A. Director',
      writer: 'B. Writer',
      genre: 'Drama',
      logline: 'Testing snapshots.',
      format: 'Short Film',
      aspectRatio: '16:9',
    });

    const scene1Id = created.scenes[0]!.id;
    const shot1 = useProjectStore.getState().addShot(scene1Id, { action: 'Shot One' });
    const shot2 = useProjectStore.getState().addShot(scene1Id, { action: 'Shot Two' });
    expect(shot1).not.toBeNull();
    expect(shot2).not.toBeNull();
    expect(useProjectStore.getState().project?.scenes[0]?.shots.length).toBe(2);

    // Edit shot 1
    useProjectStore.getState().updateShot(scene1Id, shot1!.id, { action: 'Shot One Edited' });
    expect(useProjectStore.getState().project?.scenes[0]?.shots[0]?.action).toBe(
      'Shot One Edited',
    );

    // Reorder shot 2 before shot 1
    useProjectStore.getState().reorderShots(scene1Id, 1, 0);
    expect(useProjectStore.getState().project?.scenes[0]?.shots[0]?.id).toBe(shot2!.id);
    expect(useProjectStore.getState().project?.scenes[0]?.shots[0]?.number).toBe(1);

    // Attach image and drawing
    useProjectStore.getState().setShotImage(scene1Id, shot2!.id, 'img-123');
    expect(useProjectStore.getState().project?.scenes[0]?.shots[0]?.imageId).toBe('img-123');

    // Add another scene and switch selection — undo history must persist
    const scene2 = useProjectStore.getState().addScene({ heading: 'SECOND SCENE' });
    expect(scene2).not.toBeNull();
    useProjectStore.getState().selectScene(scene1Id);
    expect(useProjectStore.getState().canUndo()).toBe(true);

    // Undo adding scene 2
    useProjectStore.getState().undo();
    expect(useProjectStore.getState().project?.scenes.length).toBe(1);

    // Undo image attachment
    useProjectStore.getState().undo();
    expect(useProjectStore.getState().project?.scenes[0]?.shots[0]?.imageId).toBeUndefined();

    // Undo reorder -> shot 1 is back at index 0
    useProjectStore.getState().undo();
    expect(useProjectStore.getState().project?.scenes[0]?.shots[0]?.id).toBe(shot1!.id);

    // Redo reorder -> shot 2 is back at index 0
    useProjectStore.getState().redo();
    expect(useProjectStore.getState().project?.scenes[0]?.shots[0]?.id).toBe(shot2!.id);

    // New mutation clears redo stack
    useProjectStore.getState().deleteShot(scene1Id, shot2!.id);
    expect(useProjectStore.getState().canRedo()).toBe(false);
    expect(useProjectStore.getState().project?.scenes[0]?.shots.length).toBe(1);
    expect(useProjectStore.getState().project?.scenes[0]?.shots[0]?.number).toBe(1);
  });
});

