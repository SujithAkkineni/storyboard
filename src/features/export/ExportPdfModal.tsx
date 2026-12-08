import { useEffect, useState } from 'react';
import { FileDown } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { useProjectStore } from '../../store/projectStore';
import { useToastStore } from '../../store/toastStore';
import type { Project } from '../../types';
import type { PdfExportScope, PdfLayoutPreset } from './pdfExport';

interface ExportPdfModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  selectedSceneId: string | null;
  selectedShotId: string | null;
}

const LAYOUT_PRESETS: Array<{ id: PdfLayoutPreset; label: string; desc: string }> = [
  { id: '2x3-landscape', label: '2×3 Landscape', desc: '6 frames / page (3×2)' },
  { id: '3x2-portrait', label: '3×2 Portrait', desc: '6 frames / page (2×3)' },
  { id: '1x1-large', label: '1×1 Large', desc: '1 hero frame / page' },
  { id: '1up-notes', label: '1-Up + Notes', desc: 'Frame + full script notes' },
];

export function ExportPdfModal({
  open,
  onClose,
  project,
  selectedSceneId,
  selectedShotId,
}: ExportPdfModalProps) {
  const pushToast = useToastStore((s) => s.pushToast);
  const [scopeType, setScopeType] = useState<'project' | 'scene' | 'shots'>('project');
  const [layout, setLayout] = useState<PdfLayoutPreset>('2x3-landscape');
  const [includeScenePages, setIncludeScenePages] = useState(false);
  const [sceneId, setSceneId] = useState<string>(selectedSceneId ?? project.scenes[0]?.id ?? '');
  const [pickedShotIds, setPickedShotIds] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const validSceneIds = new Set(project.scenes.map((sc) => sc.id));
    const validShotIds = new Set(project.scenes.flatMap((sc) => sc.shots.map((sh) => sh.id)));

    setScopeType('project');
    setSceneId(
      selectedSceneId && validSceneIds.has(selectedSceneId)
        ? selectedSceneId
        : (project.scenes[0]?.id ?? ''),
    );
    setPickedShotIds(
      selectedShotId && validShotIds.has(selectedShotId) ? [selectedShotId] : [],
    );
    setExporting(false);
  }, [open, selectedSceneId, selectedShotId, project.scenes]);

  const toggleShot = (id: string) => {
    setPickedShotIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleExport = async () => {
    await useProjectStore.getState().saveNow();
    const liveProject = useProjectStore.getState().project ?? project;
    const liveShotIds = new Set(
      liveProject.scenes.flatMap((sc) => sc.shots.map((sh) => sh.id)),
    );

    let scope: PdfExportScope;
    if (scopeType === 'project') {
      scope = { type: 'project' };
    } else if (scopeType === 'scene') {
      scope = { type: 'scene', sceneId };
    } else {
      scope = {
        type: 'shots',
        shotIds: pickedShotIds.filter((id) => liveShotIds.has(id)),
      };
    }

    setExporting(true);
    try {
      const { exportStoryboardPdf } = await import('./pdfExport');
      await exportStoryboardPdf(liveProject, {
        scope,
        layout,
        includeScenePages,
      });
      pushToast({
        variant: 'success',
        title: 'PDF exported',
        description: 'High-resolution storyboard PDF downloaded.',
      });
      onClose();
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'PDF export failed',
        description:
          err instanceof Error ? err.message : 'Unable to generate PDF document.',
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Export Storyboard PDF"
      subtitle="Renders vector frames at 2× resolution with title page and headers."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#cbd5e1]">Layout Preset</span>
          <div className="grid grid-cols-2 gap-2">
            {LAYOUT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setLayout(preset.id)}
                className={`p-2 text-left rounded border transition-colors ${
                  layout === preset.id
                    ? 'bg-[#d4a259]/15 border-[#d4a259] text-[#ededf0]'
                    : 'bg-[#0e1014] border-[#262a35] text-[#cbd5e1] hover:bg-[#161920]'
                }`}
              >
                <div className="text-xs font-semibold">{preset.label}</div>
                <div className="text-[10px] text-[#8f96a3]">{preset.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#cbd5e1]">Export Scope</span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'project', label: 'Full Project' },
                { id: 'scene', label: 'Single Scene' },
                { id: 'shots', label: 'Selected Shots' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScopeType(opt.id)}
                className={`py-2 px-2.5 text-xs font-medium rounded border transition-colors ${
                  scopeType === opt.id
                    ? 'bg-[#d4a259]/15 border-[#d4a259] text-[#d4a259]'
                    : 'bg-[#0e1014] border-[#262a35] text-[#cbd5e1] hover:bg-[#161920]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#cbd5e1] cursor-pointer">
          <input
            type="checkbox"
            checked={includeScenePages}
            onChange={(e) => setIncludeScenePages(e.target.checked)}
            className="accent-[#d4a259]"
          />
          Include scene-heading divider pages
        </label>

        {scopeType === 'scene' && (
          <div>
            <label htmlFor="pdf-scene-select" className="block text-xs text-[#8f96a3] mb-1">
              Choose Scene
            </label>
            <select
              id="pdf-scene-select"
              value={sceneId}
              onChange={(e) => setSceneId(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-[#0c0d10] border border-[#2a2d37] rounded text-[#ededf0] focus:border-[#d4a259] focus:outline-none"
            >
              {project.scenes.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  Scene {sc.number}: {sc.heading} ({sc.shots.length} shots)
                </option>
              ))}
            </select>
          </div>
        )}

        {scopeType === 'shots' && (
          <div className="space-y-1.5">
            <div className="text-xs text-[#8f96a3]">
              Select shots to include ({pickedShotIds.length} selected)
            </div>
            <div className="max-h-44 overflow-y-auto border border-[#242834] rounded bg-[#0c0d10] p-2 space-y-2">
              {project.scenes.map((sc) => (
                <div key={sc.id} className="space-y-1">
                  <div className="text-[11px] font-mono text-[#d4a259]">
                    Scene {sc.number}: {sc.heading}
                  </div>
                  {sc.shots.map((sh) => (
                    <label
                      key={sh.id}
                      className="flex items-center gap-2 text-xs text-[#cbd5e1] pl-2 py-0.5 cursor-pointer hover:bg-[#161920] rounded"
                    >
                      <input
                        type="checkbox"
                        checked={pickedShotIds.includes(sh.id)}
                        onChange={() => toggleShot(sh.id)}
                        className="accent-[#d4a259]"
                      />
                      <span className="font-mono text-[#8f96a3]">
                        {sc.number}.{sh.number}
                      </span>
                      <span className="truncate">
                        {sh.shotType} — {sh.action || 'No action'}
                      </span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#22252e]">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#1b1d24] hover:bg-[#242731] border border-[#2d313d] rounded"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] disabled:opacity-60 text-[#0a0a0c] rounded"
          >
            <FileDown className="w-3.5 h-3.5" />
            {exporting ? 'Generating PDF…' : 'Export PDF'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
