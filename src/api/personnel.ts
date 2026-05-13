import { API_BASE_URL, API_TOKEN } from './config';

export interface DepartmentApiResponse {
  _id: string;
  name: string;
  code?: string;
  description?: string;
}

export interface StationApiResponse {
  _id?: string;
  id?: string;
  name: string;
  location?: string;
  description?: string;
  category?: string;
  code?: string | null;
  stationType?: string;
}

export interface UserStationApiResponse {
  station: StationApiResponse;
  isTeamLead?: boolean;
}

export interface UserApiResponse {
  _id: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'STAFF' | 'MANAGER' | 'ADMIN';
  department?: DepartmentApiResponse | string;
  stations?: Array<StationApiResponse | UserStationApiResponse | string>;
  departments?: DepartmentApiResponse[];
  isActive?: boolean;
  isTeamLead?: boolean;
  teamLeadStations?: StationApiResponse[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UsersApiResponse {
  success: boolean;
  count?: number;
  data: UserApiResponse[];
}

export async function fetchAllUsers(token?: string): Promise<UsersApiResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/users`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch users: ${response.statusText}`
    );
  }

  return response.json();
}

export interface UpdateUserRoleResponse {
  success: boolean;
  message?: string;
  data?: UserApiResponse;
}

export async function updateUserRole(
  userId: string,
  role: 'STAFF' | 'MANAGER' | 'ADMIN',
  token?: string
): Promise<UpdateUserRoleResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/users/${userId}/role`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ role }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to update user role: ${response.statusText}`
    );
  }

  return response.json();
}
