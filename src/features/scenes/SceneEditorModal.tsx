import { useEffect, useState, type FormEvent } from 'react';
import { Modal } from '../../components/Modal';
import { INT_EXT_OPTIONS, type IntExt, type Scene } from '../../types';

interface SceneEditorModalProps {
  open: boolean;
  onClose: () => void;
  scene: Scene | null;
  onSave: (
    sceneId: string,
    patch: Partial<Omit<Scene, 'id' | 'number' | 'shots'>>,
  ) => void;
}

function parseTagList(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function SceneEditorModal({
  open,
  onClose,
  scene,
  onSave,
}: SceneEditorModalProps) {
  const [heading, setHeading] = useState('');
  const [intExt, setIntExt] = useState<IntExt>('INT');
  const [location, setLocation] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('');
  const [description, setDescription] = useState('');
  const [charactersRaw, setCharactersRaw] = useState('');
  const [propsRaw, setPropsRaw] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !scene) return;
    setHeading(scene.heading);
    setIntExt(scene.intExt);
    setLocation(scene.location);
    setTimeOfDay(scene.timeOfDay);
    setDescription(scene.description);
    setCharactersRaw(scene.characters.join(', '));
    setPropsRaw(scene.props.join(', '));
    setNotes(scene.notes);
    setError(null);
  }, [open, scene]);

  if (!scene) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!heading.trim()) {
      setError('Scene heading cannot be empty.');
      return;
    }
    onSave(scene.id, {
      heading: heading.trim(),
      intExt,
      location: location.trim(),
      timeOfDay: timeOfDay.trim() || 'DAY',
      description: description.trim(),
      characters: parseTagList(charactersRaw),
      props: parseTagList(propsRaw),
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Edit Scene ${scene.number}`}
      subtitle="Update slugline, breakdown tags, and director notes."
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
          <label htmlFor="scene-heading" className="block text-xs font-medium text-[#cbd5e1] mb-1">
            Scene Heading <span className="text-[#d4a259]">*</span>
          </label>
          <input
            id="scene-heading"
            type="text"
            autoFocus
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            placeholder="e.g. RAIN-SLICKED ALLEY"
            className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="scene-intext" className="block text-xs font-medium text-[#cbd5e1] mb-1">
              INT / EXT
            </label>
            <select
              id="scene-intext"
              value={intExt}
              onChange={(e) => setIntExt(e.target.value as IntExt)}
              className="w-full px-2.5 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
            >
              {INT_EXT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="scene-location" className="block text-xs font-medium text-[#cbd5e1] mb-1">
              Location
            </label>
            <input
              id="scene-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. APARTMENT 4B"
              className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="scene-tod" className="block text-xs font-medium text-[#cbd5e1] mb-1">
              Time of Day
            </label>
            <input
              id="scene-tod"
              type="text"
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(e.target.value)}
              placeholder="DAY / NIGHT / DUSK"
              className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="scene-desc" className="block text-xs font-medium text-[#cbd5e1] mb-1">
            Scene Description
          </label>
          <textarea
            id="scene-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief visual & narrative summary..."
            className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="scene-chars" className="block text-xs font-medium text-[#cbd5e1] mb-1">
              Characters (comma-separated)
            </label>
            <input
              id="scene-chars"
              type="text"
              value={charactersRaw}
              onChange={(e) => setCharactersRaw(e.target.value)}
              placeholder="MARA, COLE"
              className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="scene-props" className="block text-xs font-medium text-[#cbd5e1] mb-1">
              Props (comma-separated)
            </label>
            <input
              id="scene-props"
              type="text"
              value={propsRaw}
              onChange={(e) => setPropsRaw(e.target.value)}
              placeholder="Flashlight, Tape recorder"
              className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="scene-notes" className="block text-xs font-medium text-[#cbd5e1] mb-1">
            Production Notes
          </label>
          <textarea
            id="scene-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Lighting, blocking, or location notes..."
            className="w-full px-3 py-1.5 text-sm bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#22252e]">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#1b1d24] hover:bg-[#242731] border border-[#2d313d] rounded"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded"
          >
            Save Scene
          </button>
        </div>
      </form>
    </Modal>
  );
}

