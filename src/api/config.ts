
const envUrl = (
  import.meta.env.VITE_API_BASE_URL as string | undefined
)?.trim();
const BASE_URL = envUrl;


export const API_BASE_URL = BASE_URL;
export const API_TOKEN = import.meta.env.VITE_API_TOKEN as string | undefined;

/** Staging API base URL for endpoints only deployed on staging (e.g. mark-production-ready). Falls back to API_BASE_URL if not set. */
const envStagingUrl = (
  import.meta.env.VITE_API_STAGING_URL as string | undefined
)?.trim();
export const STAGING_API_BASE_URL = envStagingUrl || BASE_URL;
