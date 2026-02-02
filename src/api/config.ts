/**
 * API base URL for backend.
 * - Use VITE_API_BASE_URL when set (e.g. in .env or .env.local).
 * - In dev (npm run dev), default to local backend http://localhost:3007.
 * - Otherwise use production URL.
 */
const BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
  (import.meta.env.DEV
    ? 'http://localhost:3007'
    : 'https://inventory.createyourmeta-iv.com');

export const API_BASE_URL = BASE_URL;
export const API_TOKEN = import.meta.env.VITE_API_TOKEN as string | undefined;
