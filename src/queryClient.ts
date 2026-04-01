import { QueryClient } from '@tanstack/react-query';

/**
 * Single app-wide client (used by {@link App} and optionally stores for cache sync).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
    },
  },
});
