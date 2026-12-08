import { memo, useMemo, useState } from 'react';
import { Copy, Edit3, Film, FolderOpen, Trash2 } from 'lucide-react';
import type { Project, Shot } from '../../types';
import {
  formatRelativeDate,
  getTotalShotsCount,
} from '../../utils/projectHelpers';
import { ShotFrameThumbnail } from '../../components/ShotFrameThumbnail';

interface ProjectCardProps {
  project: Project;
  onOpen: (id: string) => void;
  onRename: (id: string, title: string) => Promise<void>;
  onDuplicate: (id: string) => void;
  onDelete: (project: Project) => void;
}

function findCoverShot(project: Project): Shot | null {
  for (const scene of project.scenes) {
    for (const shot of scene.shots) {
      if (shot.imageId || (shot.drawing && shot.drawing.shapes.length > 0)) {
        return shot;
      }
    }
  }
  return project.scenes[0]?.shots[0] ?? null;
}

export const ProjectCard = memo(function ProjectCard({
  project,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
}: ProjectCardProps) {
  const [renaming, setRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(project.title);

  const coverShot = useMemo(() => findCoverShot(project), [project]);
  const shotCount = useMemo(() => getTotalShotsCount(project), [project]);

  const commitRename = async () => {
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setDraftTitle(project.title);
      setRenaming(false);
      return;
    }
    if (trimmed !== project.title) {
      await onRename(project.id, trimmed);
    }
    setRenaming(false);
  };

  return (
    <article className="group bg-[#121317] border border-[#242731] hover:border-[#3a3f4e] rounded-md overflow-hidden flex flex-col transition-colors">
      <button
        type="button"
        onClick={() => onOpen(project.id)}
        aria-label={`Open project ${project.title}`}
        className="relative w-full text-left bg-[#0c0d10] border-b border-[#20232c] overflow-hidden focus-visible:outline-none"
      >
        {coverShot ? (
          <ShotFrameThumbnail
            shot={coverShot}
            aspectRatio={project.aspectRatio}
            className="max-h-44"
          />
        ) : (
          <div className="aspect-video w-full flex flex-col items-center justify-center gap-1.5 text-[#4b5160]">
            <Film className="w-6 h-6" />
            <span className="text-[11px] uppercase tracking-wider">Empty Board</span>
          </div>
        )}
        <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[10px] font-mono bg-[#0a0a0c]/85 border border-[#2d313d] text-[#cbd5e1] rounded">
          {project.aspectRatio}
        </span>
      </button>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          {renaming ? (
            <input
              type="text"
              autoFocus
              value={draftTitle}
              aria-label="Project title"
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={() => void commitRename()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void commitRename();
                if (e.key === 'Escape') {
                  setDraftTitle(project.title);
                  setRenaming(false);
                }
              }}
              className="w-full px-2 py-1 text-sm font-semibold bg-[#0c0d10] border border-[#d4a259] rounded text-[#ededf0] focus:outline-none"
            />
          ) : (
            <h3
              className="text-sm font-semibold text-[#ededf0] truncate cursor-pointer hover:text-[#d4a259] transition-colors"
              onClick={() => onOpen(project.id)}
              title={project.title}
            >
              {project.title}
            </h3>
          )}

          <div className="text-xs text-[#8f96a3] flex items-center gap-2 flex-wrap">
            <span>{project.format || 'Film'}</span>
            {project.director && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">Dir. {project.director}</span>
              </>
            )}
          </div>

          {project.logline && (
            <p className="text-xs text-[#6f7685] line-clamp-2 pt-0.5 leading-relaxed">
              {project.logline}
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-[#1e212a] flex items-center justify-between gap-2">
          <div className="text-[11px] text-[#7c8494]">
            <span>
              {project.scenes.length} {project.scenes.length === 1 ? 'scene' : 'scenes'} ·{' '}
              {shotCount} {shotCount === 1 ? 'shot' : 'shots'}
            </span>
            <span className="mx-1.5">·</span>
            <span>{formatRelativeDate(project.updatedAt)}</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onOpen(project.id)}
              title="Open project"
              aria-label={`Open ${project.title}`}
              className="p-1.5 text-[#cbd5e1] hover:text-[#d4a259] hover:bg-[#1d2029] rounded transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftTitle(project.title);
                setRenaming(true);
              }}
              title="Rename project"
              aria-label={`Rename ${project.title}`}
              className="p-1.5 text-[#8f96a3] hover:text-[#ededf0] hover:bg-[#1d2029] rounded transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicate(project.id)}
              title="Duplicate project"
              aria-label={`Duplicate ${project.title}`}
              className="p-1.5 text-[#8f96a3] hover:text-[#ededf0] hover:bg-[#1d2029] rounded transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(project)}
              title="Delete project"
              aria-label={`Delete ${project.title}`}
              className="p-1.5 text-[#8f96a3] hover:text-red-400 hover:bg-[#1d2029] rounded transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
});

