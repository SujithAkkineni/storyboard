import type { Project, ProjectExportBundle, StoredImage } from '../types';
import { blobToDataUrl, dataUrlToBlob } from '../utils/imageProcessing';
import { generateId } from '../utils/id';
import { renumberProject } from '../utils/projectHelpers';
import { db } from './database';

export interface ProjectRepository {
  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | undefined>;
  saveProject(project: Project): Promise<Project>;
  deleteProject(id: string): Promise<void>;
  duplicateProject(id: string): Promise<Project>;
  saveImage(blob: Blob, width: number, height: number, mimeType: string): Promise<StoredImage>;
  getImage(id: string): Promise<StoredImage | undefined>;
  deleteImage(id: string): Promise<void>;
  exportProjectBundle(id: string): Promise<ProjectExportBundle>;
  importProjectBundle(
    bundle: ProjectExportBundle,
    mode: 'new' | 'overwrite',
  ): Promise<Project>;
}

function collectProjectImageIds(project: Project): Set<string> {
  const ids = new Set<string>();
  for (const scene of project.scenes) {
    for (const shot of scene.shots) {
      if (shot.imageId) {
        ids.add(shot.imageId);
      }
    }
  }
  return ids;
}

export const dexieProjectRepository: ProjectRepository = {
  async listProjects(): Promise<Project[]> {
    const rows = await db.projects.orderBy('updatedAt').reverse().toArray();
    return rows.map((project) => renumberProject(project));
  },

  async getProject(id: string): Promise<Project | undefined> {
    const project = await db.projects.get(id);
    return project ? renumberProject(project) : undefined;
  },

  async saveProject(project: Project): Promise<Project> {
    const normalized = renumberProject({
      ...project,
      updatedAt: new Date().toISOString(),
    });
    await db.projects.put(normalized);
    return normalized;
  },

  async deleteProject(id: string): Promise<void> {
    const target = await db.projects.get(id);
    if (!target) return;

    const candidateImageIds = collectProjectImageIds(target);
    await db.projects.delete(id);

    if (candidateImageIds.size > 0) {
      const remainingProjects = await db.projects.toArray();
      const stillReferenced = new Set<string>();
      for (const proj of remainingProjects) {
        for (const imgId of collectProjectImageIds(proj)) {
          stillReferenced.add(imgId);
        }
      }
      const orphanIds = [...candidateImageIds].filter((imgId) => !stillReferenced.has(imgId));
      if (orphanIds.length > 0) {
        await db.images.bulkDelete(orphanIds);
      }
    }
  },

  async duplicateProject(id: string): Promise<Project> {
    const source = await db.projects.get(id);
    if (!source) {
      throw new Error('Project not found.');
    }

    const now = new Date().toISOString();
    const imageMap = new Map<string, string>();

    for (const imgId of collectProjectImageIds(source)) {
      const existingImg = await db.images.get(imgId);
      if (existingImg) {
        const newImgId = generateId();
        await db.images.put({
          ...existingImg,
          id: newImgId,
          createdAt: now,
        });
        imageMap.set(imgId, newImgId);
      }
    }

    const cloned: Project = renumberProject({
      ...structuredClone(source),
      id: generateId(),
      title: `${source.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
      scenes: source.scenes.map((scene) => ({
        ...structuredClone(scene),
        id: generateId(),
        shots: scene.shots.map((shot) => ({
          ...structuredClone(shot),
          id: generateId(),
          imageId: shot.imageId ? (imageMap.get(shot.imageId) ?? shot.imageId) : undefined,
        })),
      })),
    });

    await db.projects.put(cloned);
    return cloned;
  },

  async saveImage(
    blob: Blob,
    width: number,
    height: number,
    mimeType: string,
  ): Promise<StoredImage> {
    const record: StoredImage = {
      id: generateId(),
      blob,
      mimeType,
      width,
      height,
      createdAt: new Date().toISOString(),
    };
    await db.images.put(record);
    return record;
  },

  async getImage(id: string): Promise<StoredImage | undefined> {
    return db.images.get(id);
  },

  async deleteImage(id: string): Promise<void> {
    await db.images.delete(id);
  },

  async exportProjectBundle(id: string): Promise<ProjectExportBundle> {
    const project = await this.getProject(id);
    if (!project) {
      throw new Error('Project not found for export.');
    }

    const imageIds = collectProjectImageIds(project);
    const images: Record<string, string> = {};

    for (const imgId of imageIds) {
      const stored = await db.images.get(imgId);
      if (stored) {
        images[imgId] = await blobToDataUrl(stored.blob);
      }
    }

    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      project,
      images: Object.keys(images).length > 0 ? images : undefined,
    };
  },

  async importProjectBundle(
    bundle: ProjectExportBundle,
    mode: 'new' | 'overwrite',
  ): Promise<Project> {
    const now = new Date().toISOString();
    const imageIdRemap = new Map<string, string>();

    if (bundle.images) {
      for (const [origId, dataUrl] of Object.entries(bundle.images)) {
        const blob = await dataUrlToBlob(dataUrl);
        const targetId = mode === 'new' ? generateId() : origId;
        await db.images.put({
          id: targetId,
          blob,
          mimeType: blob.type || 'image/webp',
          width: 0,
          height: 0,
          createdAt: now,
        });
        imageIdRemap.set(origId, targetId);
      }
    }

    const projectToSave: Project = renumberProject({
      ...structuredClone(bundle.project),
      id: mode === 'new' ? generateId() : bundle.project.id,
      title:
        mode === 'new' && bundle.project.title
          ? bundle.project.title
          : bundle.project.title,
      createdAt: mode === 'new' ? now : bundle.project.createdAt,
      updatedAt: now,
      scenes: bundle.project.scenes.map((scene) => ({
        ...structuredClone(scene),
        id: mode === 'new' ? generateId() : scene.id,
        shots: scene.shots.map((shot) => ({
          ...structuredClone(shot),
          id: mode === 'new' ? generateId() : shot.id,
          imageId: shot.imageId
            ? (imageIdRemap.get(shot.imageId) ?? shot.imageId)
            : undefined,
        })),
      })),
    });

    await db.projects.put(projectToSave);
    return projectToSave;
  },
};

