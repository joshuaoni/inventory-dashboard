/**
 * API base URL for backend.
 * - Use VITE_API_BASE_URL when set (e.g. in .env or .env.local).
 * - In dev (npm run dev), default to local backend http://localhost:3007.
 * - Otherwise use production URL.
 */
const envUrl = (
  import.meta.env.VITE_API_BASE_URL as string | undefined
)?.trim();
const BASE_URL =
  envUrl ||
  (import.meta.env.DEV
    ? 'https://inventory.createyourmeta-iv.com'
    : 'https://inventory.createyourmeta-iv.com');

if (import.meta.env.DEV) {
  console.log(
    '[API] Base URL:',
    BASE_URL,
    envUrl ? '(from VITE_API_BASE_URL)' : '(default localhost)'
  );
}

export const API_BASE_URL = BASE_URL;
export const API_TOKEN = import.meta.env.VITE_API_TOKEN as string | undefined;

/** Staging API base URL for endpoints only deployed on staging (e.g. mark-production-ready). Falls back to API_BASE_URL if not set. */
const envStagingUrl = (
  import.meta.env.VITE_API_STAGING_URL as string | undefined
)?.trim();
export const STAGING_API_BASE_URL = envStagingUrl || BASE_URL;
