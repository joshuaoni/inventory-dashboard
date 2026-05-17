import { useLayoutEffect } from 'react';
import { useLoadingStore } from '../store/loadingStore';

/**
 * Registers a loading state with the global loader.
 * While `isLoading` is true the single app-level LoadingScreen stays visible.
 * Use this instead of returning a per-page spinner.
 */
export function usePageLoading(isLoading: boolean) {
  const increment = useLoadingStore((s) => s.increment);
  const decrement = useLoadingStore((s) => s.decrement);

  useLayoutEffect(() => {
    if (isLoading) {
      increment();
      return () => decrement();
    }
  }, [isLoading]); // eslint-disable-line react-hooks/exhaustive-deps
}
