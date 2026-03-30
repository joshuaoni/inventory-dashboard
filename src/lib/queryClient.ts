import { QueryClient } from '@tanstack/react-query';

export const QUERY_CACHE_TIME_MS = 1000 * 60 * 60 * 12;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      gcTime: QUERY_CACHE_TIME_MS,
      refetchOnWindowFocus: false,
    },
  },
});
