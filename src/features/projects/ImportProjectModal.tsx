import { useRef, useState, type ChangeEvent } from 'react';
import { AlertCircle, CheckCircle2, FileJson, Upload } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { dexieProjectRepository } from '../../db';
import type { Project, ProjectExportBundle } from '../../types';
import { validateProjectImport } from '../../utils/validation';
import { getTotalShotsCount } from '../../utils/projectHelpers';

interface ImportProjectModalProps {
  open: boolean;
  onClose: () => void;
  existingProjects: Project[];
  onImported: (project: Project) => void;
}

export function ImportProjectModal({
  open,
  onClose,
  existingProjects,
  onImported,
}: ImportProjectModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [validatedBundle, setValidatedBundle] = useState<ProjectExportBundle | null>(null);
  const [importing, setImporting] = useState(false);

  const resetState = () => {
    setFileName(null);
    setErrors([]);
    setValidatedBundle(null);
    setImporting(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setErrors([]);
    setValidatedBundle(null);

    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        setErrors(['File is not valid JSON. Check syntax and try again.']);
        return;
      }

      const result = validateProjectImport(parsed);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setValidatedBundle(result.bundle);
    } catch {
      setErrors(['Failed to read the selected file.']);
    }
  };

  const matchingExisting = validatedBundle
    ? existingProjects.find((p) => p.id === validatedBundle.project.id)
    : undefined;

  const handleConfirmImport = async (mode: 'new' | 'overwrite') => {
    if (!validatedBundle) return;
    setImporting(true);
    try {
      const saved = await dexieProjectRepository.importProjectBundle(validatedBundle, mode);
      resetState();
      onImported(saved);
      onClose();
    } catch (err) {
      setErrors([
        err instanceof Error
          ? err.message
          : 'Failed to store imported project in local database.',
      ]);
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import Project JSON"
      subtitle="Validate and restore a Storyboard Studio export file."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileSelected}
          className="hidden"
          aria-label="Choose JSON file to import"
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full border border-dashed border-[#343846] hover:border-[#d4a259]/70 bg-[#0e1014] hover:bg-[#14171d] rounded-md p-6 flex flex-col items-center justify-center gap-2 text-center transition-colors"
        >
          <Upload className="w-6 h-6 text-[#d4a259]" />
          <div className="text-xs font-medium text-[#ededf0]">
            {fileName ? `Selected: ${fileName}` : 'Click to select a Storyboard JSON file'}
          </div>
          <div className="text-[11px] text-[#8f96a3]">
            Validates schema, scenes, shots, and embedded frames offline
          </div>
        </button>

        {errors.length > 0 && (
          <div
            role="alert"
            className="bg-red-950/40 border border-red-500/40 rounded-md p-3 space-y-1.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Import validation failed ({errors.length}{' '}
              {errors.length === 1 ? 'issue' : 'issues'})
            </div>
            <ul className="list-disc pl-5 text-xs text-red-200/90 space-y-0.5 max-h-40 overflow-y-auto">
              {errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {validatedBundle && (
          <div className="bg-[#161920] border border-[#2a2e3a] rounded-md p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Valid Storyboard Bundle
            </div>
            <div className="flex items-start gap-2.5 text-xs text-[#cbd5e1]">
              <FileJson className="w-4 h-4 text-[#d4a259] mt-0.5 shrink-0" />
              <div className="space-y-0.5">
                <div className="font-semibold text-[#ededf0]">
                  {validatedBundle.project.title}
                </div>
                <div className="text-[#9ca3af]">
                  {validatedBundle.project.scenes.length} scenes ·{' '}
                  {getTotalShotsCount(validatedBundle.project)} shots ·{' '}
                  {validatedBundle.project.aspectRatio}
                </div>
              </div>
            </div>

            {matchingExisting && (
              <div className="text-xs text-[#d4a259] bg-[#d4a259]/10 border border-[#d4a259]/30 rounded px-2.5 py-2">
                A project named &ldquo;{matchingExisting.title}&rdquo; with this ID already
                exists locally. Choose whether to overwrite it or merge as a new copy.
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="px-3 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#1b1d24] hover:bg-[#242731] border border-[#2d313d] rounded"
              >
                Cancel
              </button>
              {matchingExisting && (
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => void handleConfirmImport('overwrite')}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-500 disabled:opacity-60 rounded"
                >
                  Overwrite Existing
                </button>
              )}
              <button
                type="button"
                disabled={importing}
                onClick={() => void handleConfirmImport('new')}
                className="px-3.5 py-1.5 text-xs font-medium bg-[#d4a259] hover:bg-[#dfa95b] disabled:opacity-60 text-[#0a0a0c] rounded"
              >
                {importing
                  ? 'Importing…'
                  : matchingExisting
                    ? 'Import as New Project'
                    : 'Import Project'}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

