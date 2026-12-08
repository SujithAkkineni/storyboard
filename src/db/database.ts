import Dexie, { type Table } from 'dexie';
import type { Project, StoredImage } from '../types';

export class StoryboardDatabase extends Dexie {
  projects!: Table<Project, string>;
  images!: Table<StoredImage, string>;

  constructor() {
    super('storyboard_studio_db');
    this.version(1).stores({
      projects: 'id, title, updatedAt, createdAt',
      images: 'id, createdAt',
    });
  }
}

export const db = new StoryboardDatabase();

