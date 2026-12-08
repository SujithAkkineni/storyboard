import { useEffect, useState } from 'react';
import { dexieProjectRepository } from '../db';

interface CachedEntry {
  url: string;
  refs: number;
}

const urlCache = new Map<string, CachedEntry>();

export function invalidateStoredImageCache(imageId: string): void {
  const existing = urlCache.get(imageId);
  if (existing) {
    URL.revokeObjectURL(existing.url);
    urlCache.delete(imageId);
  }
}

export function useStoredImageUrl(imageId?: string): {
  url: string | null;
  missing: boolean;
  loading: boolean;
} {
  const [state, setState] = useState<{
    url: string | null;
    missing: boolean;
    loading: boolean;
  }>(() => {
    if (!imageId) return { url: null, missing: false, loading: false };
    const cached = urlCache.get(imageId);
    if (cached) return { url: cached.url, missing: false, loading: false };
    return { url: null, missing: false, loading: true };
  });

  useEffect(() => {
    if (!imageId) {
      setState({ url: null, missing: false, loading: false });
      return;
    }

    let cancelled = false;
    const cached = urlCache.get(imageId);
    if (cached) {
      cached.refs += 1;
      setState({ url: cached.url, missing: false, loading: false });
      return () => {
        const entry = urlCache.get(imageId);
        if (entry) {
          entry.refs -= 1;
        }
      };
    }

    setState({ url: null, missing: false, loading: true });

    void dexieProjectRepository
      .getImage(imageId)
      .then((stored) => {
        if (cancelled) return;
        if (!stored) {
          setState({ url: null, missing: true, loading: false });
          return;
        }
        const existing = urlCache.get(imageId);
        if (existing) {
          existing.refs += 1;
          setState({ url: existing.url, missing: false, loading: false });
          return;
        }
        const objectUrl = URL.createObjectURL(stored.blob);
        urlCache.set(imageId, { url: objectUrl, refs: 1 });
        setState({ url: objectUrl, missing: false, loading: false });
      })
      .catch(() => {
        if (!cancelled) {
          setState({ url: null, missing: true, loading: false });
        }
      });

    return () => {
      cancelled = true;
      const entry = urlCache.get(imageId);
      if (entry) {
        entry.refs = Math.max(0, entry.refs - 1);
      }
    };
  }, [imageId]);

  return state;
}

