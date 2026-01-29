const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://inventory.createyourmeta-iv.com';
const API_TOKEN = import.meta.env.VITE_API_TOKEN;

export interface DepartmentApiResponse {
  _id: string;
  name: string;
  code?: string;
  description?: string;
}

export interface StationApiResponse {
  _id: string;
  name: string;
  location?: string;
  description?: string;
  category?: string;
}

export interface UserApiResponse {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'STAFF' | 'MANAGER' | 'ADMIN';
  department?: DepartmentApiResponse | string;
  stations?: StationApiResponse[] | string[];
  departments?: DepartmentApiResponse[];
  isActive?: boolean;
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
