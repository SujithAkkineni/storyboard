import { useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/ToastContainer';
import { dexieProjectRepository } from './db';
import { DashboardPage } from './pages/DashboardPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { useProjectStore } from './store/projectStore';
import { useToastStore } from './store/toastStore';
import { createSampleProject } from './utils/seed';

const SAMPLE_SEED_FLAG = 'storyboard_studio_sample_seeded_v1';
const SAMPLE_REALISTIC_UPGRADE_FLAG = 'storyboard_studio_sample_v2_realistic';

export function App() {
  const project = useProjectStore((s) => s.project);
  const closeProject = useProjectStore((s) => s.closeProject);
  const loadProjects = useProjectStore((s) => s.loadProjects);
  const pushToast = useToastStore((s) => s.pushToast);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const existing = await loadProjects();
        if (!active) return;

        const alreadySeeded = localStorage.getItem(SAMPLE_SEED_FLAG) === 'true';
        const alreadyUpgraded =
          localStorage.getItem(SAMPLE_REALISTIC_UPGRADE_FLAG) === 'true';

        if (!alreadySeeded && existing.length === 0) {
          const sample = createSampleProject();
          await dexieProjectRepository.saveProject(sample);
          localStorage.setItem(SAMPLE_SEED_FLAG, 'true');
          localStorage.setItem(SAMPLE_REALISTIC_UPGRADE_FLAG, 'true');
          await loadProjects();
        } else if (!alreadyUpgraded) {
          const legacySample = existing.find(
            (p) =>
              p.title === 'THE LAST CALL' &&
              p.scenes.some((sc) =>
                sc.shots.some(
                  (sh) => !sh.imageId && (!sh.drawing || sh.drawing.shapes.length === 0),
                ),
              ),
          );
          if (legacySample) {
            const freshSample = createSampleProject();
            const upgraded = {
              ...freshSample,
              id: legacySample.id,
              createdAt: legacySample.createdAt,
            };
            await dexieProjectRepository.saveProject(upgraded);
            await loadProjects();
          }
          localStorage.setItem(SAMPLE_SEED_FLAG, 'true');
          localStorage.setItem(SAMPLE_REALISTIC_UPGRADE_FLAG, 'true');
        }
      } catch {
        pushToast({
          variant: 'error',
          title: 'Storage initialization error',
          description:
            'Could not access IndexedDB. Ensure browser storage is enabled and not restricted.',
        });
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [loadProjects, pushToast]);

  return (
    <ErrorBoundary onResetToDashboard={closeProject}>
      {project ? <WorkspacePage /> : <DashboardPage />}
      <ToastContainer />
    </ErrorBoundary>
  );
}

export default App;

