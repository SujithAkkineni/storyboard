import { useState } from 'react';
import { Clapperboard, Plus, Sparkles, Upload } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { dexieProjectRepository } from '../db';
import { ImportProjectModal } from '../features/projects/ImportProjectModal';
import { ProjectCard } from '../features/projects/ProjectCard';
import { ProjectFormModal } from '../features/projects/ProjectFormModal';
import { useProjectStore } from '../store/projectStore';
import { useToastStore } from '../store/toastStore';
import type { Project } from '../types';
import { createSampleProject } from '../utils/seed';

export function DashboardPage() {
  const projects = useProjectStore((s) => s.projects);
  const projectsLoaded = useProjectStore((s) => s.projectsLoaded);
  const openProject = useProjectStore((s) => s.openProject);
  const createProject = useProjectStore((s) => s.createProject);
  const renameProject = useProjectStore((s) => s.renameProject);
  const duplicateProject = useProjectStore((s) => s.duplicateProject);
  const deleteProject = useProjectStore((s) => s.deleteProject);
  const loadProjects = useProjectStore((s) => s.loadProjects);
  const pushToast = useToastStore((s) => s.pushToast);

  const [showNewModal, setShowNewModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const handleOpen = async (id: string) => {
    try {
      await openProject(id);
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Could not open project',
        description: err instanceof Error ? err.message : 'Storage read failed.',
      });
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const copy = await duplicateProject(id);
      pushToast({
        variant: 'success',
        title: 'Project duplicated',
        description: `Created "${copy.title}".`,
      });
    } catch {
      pushToast({
        variant: 'error',
        title: 'Duplicate failed',
        description: 'Could not duplicate the project in local storage.',
      });
    }
  };

  const handleRename = async (id: string, title: string) => {
    try {
      await renameProject(id, title);
    } catch (err) {
      pushToast({
        variant: 'error',
        title: 'Rename failed',
        description: err instanceof Error ? err.message : 'Title cannot be empty.',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProject(deleteTarget.id);
      pushToast({
        variant: 'info',
        title: 'Project deleted',
        description: `"${deleteTarget.title}" was removed.`,
      });
    } catch {
      pushToast({
        variant: 'error',
        title: 'Delete failed',
        description: 'Unable to remove project from local storage.',
      });
    }
  };

  const handleLoadSample = async () => {
    try {
      const sample = createSampleProject();
      await dexieProjectRepository.saveProject(sample);
      await loadProjects();
      pushToast({
        variant: 'success',
        title: 'Sample project added',
        description: '"THE LAST CALL" is ready to explore.',
      });
    } catch {
      pushToast({
        variant: 'error',
        title: 'Could not load sample',
        description: 'Local storage write failed.',
      });
    }
  };

  const hasSampleAlready = projects.some((p) => p.title === 'THE LAST CALL');

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-[#ededf0] flex flex-col">
      <header className="border-b border-[#1e212a] bg-[#0e1014]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-[#d4a259]/15 border border-[#d4a259]/40 flex items-center justify-center text-[#d4a259]">
              <Clapperboard className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-[#ededf0]">
                Storyboard Studio
              </h1>
              <p className="text-[11px] text-[#7c8494] hidden sm:block">
                Local-first pre-production &amp; shot planning
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!hasSampleAlready && (
              <button
                type="button"
                onClick={() => void handleLoadSample()}
                title="Load sample project THE LAST CALL"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#16181f] hover:bg-[#1f222c] border border-[#282c38] rounded transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#d4a259]" />
                Sample Project
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#cbd5e1] bg-[#16181f] hover:bg-[#1f222c] border border-[#282c38] rounded transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </button>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              New Project
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {!projectsLoaded ? (
          <div className="py-20 text-center text-xs text-[#7c8494]">
            Loading local projects…
          </div>
        ) : projects.length === 0 ? (
          <div className="border border-dashed border-[#262932] bg-[#0e1014] rounded-md py-20 px-6 flex flex-col items-center justify-center text-center max-w-xl mx-auto mt-10">
            <div className="w-11 h-11 rounded-md bg-[#161920] border border-[#292d38] flex items-center justify-center text-[#d4a259] mb-4">
              <Clapperboard className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-[#ededf0]">
              Start visualizing your film.
            </h2>
            <p className="text-xs text-[#8f96a3] mt-1.5 max-w-sm leading-relaxed">
              Create scenes, sketch or upload storyboard frames, and generate production-ready
              shot lists and PDFs offline.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#d4a259] hover:bg-[#dfa95b] text-[#0a0a0c] rounded transition-colors"
              >
                <Plus className="w-4 h-4" />
                + New Project
              </button>
              <button
                type="button"
                onClick={() => void handleLoadSample()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#cbd5e1] bg-[#16181f] hover:bg-[#1f222c] border border-[#282c38] rounded transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#d4a259]" />
                Load &ldquo;THE LAST CALL&rdquo;
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8f96a3]">
                Projects ({projects.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  onOpen={(id) => void handleOpen(id)}
                  onRename={handleRename}
                  onDuplicate={(id) => void handleDuplicate(id)}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      <ProjectFormModal
        open={showNewModal}
        onClose={() => setShowNewModal(false)}
        onSubmit={async (values) => {
          await createProject(values);
        }}
      />

      <ImportProjectModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        existingProjects={projects}
        onImported={(imported) => {
          void loadProjects();
          void openProject(imported.id);
          pushToast({
            variant: 'success',
            title: 'Project imported',
            description: `Opened "${imported.title}".`,
          });
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteConfirm()}
        title="Delete Project"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title ?? ''}" and its stored frames? This cannot be undone.`}
        confirmLabel="Delete Project"
        danger
      />
    </div>
  );
}

