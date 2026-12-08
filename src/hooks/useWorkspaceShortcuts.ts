import { useEffect } from 'react';

interface WorkspaceShortcutsOptions {
  enabled: boolean;
  onNewShot: () => void;
  onDeleteShot: () => void;
  onDuplicateShot: () => void;
  onSaveNow: () => void;
  onNavigateShot: (dir: 'prev' | 'next') => void;
  onUndo: () => void;
  onRedo: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  return target.isContentEditable;
}

export function useWorkspaceShortcuts({
  enabled,
  onNewShot,
  onDeleteShot,
  onDuplicateShot,
  onSaveNow,
  onNavigateShot,
  onUndo,
  onRedo,
}: WorkspaceShortcutsOptions): void {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const typing = isEditableTarget(e.target);

      // Ctrl/Cmd+S always saves immediately
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        onSaveNow();
        return;
      }

      if (typing) return;

      if (mod && e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        onRedo();
        return;
      }

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        onUndo();
        return;
      }

      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        onRedo();
        return;
      }

      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        onDuplicateShot();
        return;
      }

      if (mod || e.altKey) return;

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        onNewShot();
      } else if (e.key === 'Delete') {
        e.preventDefault();
        onDeleteShot();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onNavigateShot('prev');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onNavigateShot('next');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    enabled,
    onNewShot,
    onDeleteShot,
    onDuplicateShot,
    onSaveNow,
    onNavigateShot,
    onUndo,
    onRedo,
  ]);
}

