import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../../components/Modal';
import { ASPECT_RATIOS, PROJECT_FORMATS, type AspectRatio, type Project } from '../../types';
import type { CreateProjectInput } from '../../store/projectStore';

interface ProjectFormModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: CreateProjectInput) => Promise<void> | void;
  initialProject?: Project | null;
}

export function ProjectFormModal({
  open,
  onClose,
  onSubmit,
  initialProject,
}: ProjectFormModalProps) {
  const isEditing = Boolean(initialProject);

  const [title, setTitle] = useState('');
  const [director, setDirector] = useState('');
  const [writer, setWriter] = useState('');
  const [genre, setGenre] = useState('');
  const [format, setFormat] = useState<string>('Short Film');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [logline, setLogline] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialProject) {
      setTitle(initialProject.title);
      setDirector(initialProject.director);
      setWriter(initialProject.writer);
      setGenre(initialProject.genre);
      setFormat(initialProject.format || 'Short Film');
      setAspectRatio(initialProject.aspectRatio);
      setLogline(initialProject.logline);
    } else {
      setTitle('');
      setDirector('');
      setWriter('');
      setGenre('');
      setFormat('Short Film');
      setAspectRatio('16:9');
      setLogline('');
    }
    setError(null);
    setSubmitting(false);
  }, [open, initialProject]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Project title is required.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        director: director.trim(),
        writer: writer.trim(),
        genre: genre.trim(),
        logline: logline.trim(),
        format: format.trim() || 'Short Film',
        aspectRatio,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Project Details' : 'New Project'}
      subtitle={
        isEditing
          ? 'Update production metadata and frame aspect ratio.'
          : 'Configure production details for your storyboard.'
      }
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div
            role="alert"
            className="text-xs text-red-300 bg-red-950/50 border border-red-500/40 rounded px-3 py-2"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="proj-title" className="block text-xs font-medium text-[#cbd5e1] mb-1">
            Title <span className="text-[#d4a259]">*</span>
          </label>
          <input
            id="proj-title"
            type="text"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. THE LAST CALL"
            className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] placeholder:text-[#525866] focus:border-[#d4a259] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="proj-director" className="block text-xs font-medium text-[#cbd5e1] mb-1">
              Director
            </label>
            <input
              id="proj-director"
              type="text"
              value={director}
              onChange={(e) => setDirector(e.target.value)}
              placeholder="Director name"
              className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] placeholder:text-[#525866] focus:border-[#d4a259] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="proj-writer" className="block text-xs font-medium text-[#cbd5e1] mb-1">
              Writer
            </label>
            <input
              id="proj-writer"
              type="text"
              value={writer}
              onChange={(e) => setWriter(e.target.value)}
              placeholder="Writer name"
              className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] placeholder:text-[#525866] focus:border-[#d4a259] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="proj-format" className="block text-xs font-medium text-[#cbd5e1] mb-1">
              Format
            </label>
            <select
              id="proj-format"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full px-2.5 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
            >
              {PROJECT_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="proj-aspect" className="block text-xs font-medium text-[#cbd5e1] mb-1">
              Aspect Ratio
            </label>
            <select
              id="proj-aspect"
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
              className="w-full px-2.5 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
            >
              {ASPECT_RATIOS.map((ar) => (
                <option key={ar} value={ar}>
                  {ar}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="proj-genre" className="block text-xs font-medium text-[#cbd5e1] mb-1">
              Genre
            </label>
            <input
              id="proj-genre"
              type="text"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="e.g. Sci-Fi Noir"
              className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] placeholder:text-[#525866] focus:border-[#d4a259] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="proj-logline" className="block text-xs font-medium text-[#cbd5e1] mb-1">
            Logline
          </label>
          <textarea
            id="proj-logline"
            rows={2}
            value={logline}
            onChange={(e) => setLogline(e.target.value)}
            placeholder="One-sentence summary of the film..."
            className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] placeholder:text-[#525866] focus:border-[#d4a259] focus:outline-none resize-y"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#22252e]">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#1b1d24] hover:bg-[#242731] border border-[#2d313d] rounded transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-3.5 py-1.5 text-xs font-medium bg-[#d4a259] hover:bg-[#dfa95b] disabled:opacity-60 text-[#0a0a0c] rounded transition-colors"
          >
            {submitting
              ? 'Saving…'
              : isEditing
                ? 'Save Changes'
                : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

