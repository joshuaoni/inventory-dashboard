import type {
  Persister,
  PersistedClient,
} from '@tanstack/react-query-persist-client';
import type { Query } from '@tanstack/react-query';
import { del, get, set } from 'idb-keyval';
import { QUERY_CACHE_TIME_MS } from './queryClient';
import { projectKeys } from '../queries/projects';
import { workstationKeys } from '../queries/workstations';

const PERSISTED_QUERY_CACHE_KEY = 'inventory-dashboard-react-query-cache';
const PERSISTED_QUERY_CACHE_BUSTER = 'v1';
const PERSISTED_QUERY_MAX_AGE = QUERY_CACHE_TIME_MS;

const PERSISTED_QUERY_ROOTS = new Set<string>([
  projectKeys.all[0],
  projectKeys.details()[0],
  workstationKeys.all[0],
  'adminDashboardProjects',
  'adminDashboardTransfers',
  'adminDashboardUsers',
  'adminDashboardLogs',
]);

function shouldPersistQuery(queryKey: readonly unknown[]) {
  const root = queryKey[0];
  return typeof root === 'string' && PERSISTED_QUERY_ROOTS.has(root);
}

export const indexedDbPersister: Persister = {
  persistClient: async (client: PersistedClient) => {
    await set(PERSISTED_QUERY_CACHE_KEY, client);
  },
  restoreClient: async () => {
    return (await get<PersistedClient>(PERSISTED_QUERY_CACHE_KEY)) ?? undefined;
  },
  removeClient: async () => {
    await del(PERSISTED_QUERY_CACHE_KEY);
  },
};

export const queryPersistenceOptions = {
  persister: indexedDbPersister,
  buster: PERSISTED_QUERY_CACHE_BUSTER,
  maxAge: PERSISTED_QUERY_MAX_AGE,
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Query) =>
      query.state.status === 'success' && shouldPersistQuery(query.queryKey),
  },
};

export async function clearPersistedQueryCache() {
  await indexedDbPersister.removeClient();
}
