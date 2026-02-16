import { API_BASE_URL, API_TOKEN } from './config';

export interface ActivityLogUser {
  _id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface ActivityLog {
  _id: string;
  user?: ActivityLogUser | string;
  action: string;
  resource: string;
  resourceId?: string;
  method: string;
  path: string;
  ip?: string;
  userAgent?: string;
  message?: string;
  createdAt: string;
}

export interface ActivityLogsResponse {
  success: boolean;
  logs: ActivityLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ActivityLogsQuery {
  action?: string;
  resource?: string;
  userId?: string;
  method?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export async function fetchActivityLogs(
  params: ActivityLogsQuery = {},
  token?: string
): Promise<ActivityLogsResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    query.set(key, String(value));
  }

  const url = `${API_BASE_URL}/api/logs${
    query.toString() ? `?${query.toString()}` : ''
  }`;

  const response = await fetch(url, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as any).message ||
        `Failed to fetch activity logs: ${response.statusText}`
    );
  }

  return response.json();
}

