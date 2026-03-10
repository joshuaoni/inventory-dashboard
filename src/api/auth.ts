export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: 'STAFF';
  department?: string;
  stations?: string[];
}

export interface RegisterResponse {
  message?: string;
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  message?: string;
  token?: string;
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  };
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message?: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  message?: string;
}

export interface CurrentUserData {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'STAFF' | 'MANAGER' | 'ADMIN';
  department?: {
    _id: string;
    name: string;
    code?: string;
    description?: string;
    createdAt?: string;
    updatedAt?: string;
    __v?: number;
  };
  stations?: Array<{
    _id: string;
    name: string;
    location?: string;
    description?: string;
    category?: string;
  }>;
  /** Stations where this user is the team lead (backend sets Station.teamLead = user). Only present when user is team lead of at least one station. */
  leadingStations?: Array<{
    _id: string;
    name: string;
    location?: string;
    description?: string;
    category?: string;
    code?: string;
  }>;
  /**
   * Projects where this user is in project.stations[].assignedTo (per-station assignment).
   * Returned by login and GET /me when the user is assigned to at least one project station.
   * Each project's stations array is filtered to only stations where this user is in assignedTo.
   */
  assignedProjects?: Array<{
    _id: string;
    projectCode?: string;
    projectName: string;
    description?: string;
    projectType?: string;
    quantity?: number;
    categories?: Array<{ _id: string; name?: string }>;
    stations: Array<{
      station: { _id: string; name: string };
      index: number;
      assignedTo?: Array<{ _id: string; firstName?: string; lastName?: string; email?: string }>;
    }>;
    startDate?: string;
    deadline?: string;
    status?: string;
    createdBy?: { _id: string; firstName?: string; lastName?: string };
    createdAt?: string;
    updatedAt?: string;
  }>;
  departments?: Array<{
    _id: string;
    name: string;
    code?: string;
    description?: string;
  }>;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
}

export interface CurrentUserResponse {
  success: boolean;
  user: CurrentUserData;
}

import { API_BASE_URL, API_TOKEN } from './config';

export async function registerUser(
  data: RegisterRequest
): Promise<RegisterResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      role: data.role,
      department: data.department || '',
      stations: data.stations || [],
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    // Prefer detailed validation errors from backend (e.g. password length)
    const validationMessage =
      Array.isArray((errorData as any).errors) && (errorData as any).errors.length > 0
        ? (errorData as any).errors.map((e: any) => e.msg).join(', ')
        : undefined;

    throw new Error(
      validationMessage ||
        (errorData as any).message ||
        `Registration failed: ${response.statusText}`
    );
  }

  return response.json();
}

export async function loginUser(
  data: LoginRequest
): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: data.email,
      password: data.password,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Login failed: ${response.statusText}`
    );
  }

  return response.json();
}

export async function resetPassword(
  data: ResetPasswordRequest
): Promise<ResetPasswordResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      token: data.token,
      newPassword: data.newPassword,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Password reset failed: ${response.statusText}`
    );
  }

  return response.json();
}

export async function forgotPassword(
  data: ForgotPasswordRequest
): Promise<ForgotPasswordResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: data.email,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to send password reset link: ${response.statusText}`
    );
  }

  return response.json();
}

export async function getCurrentUser(
  token?: string
): Promise<CurrentUserResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  // Use provided token or fall back to env token
  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch user profile: ${response.statusText}`
    );
  }

  return response.json();
}

export interface DeleteUserAccountResponse {
  message?: string;
}

export async function deleteUserAccount(
  userId: string,
  token?: string
): Promise<DeleteUserAccountResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/delete-account`, {
    method: 'DELETE',
    headers,
    body: JSON.stringify({ userId }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as any).message || `Failed to delete user: ${response.statusText}`
    );
  }

  return response.json();
}

export interface LogoutResponse {
  success: boolean;
  message?: string;
}

export async function logoutUser(token?: string): Promise<LogoutResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
    method: 'POST',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Logout failed: ${response.statusText}`
    );
  }

  return response.json();
}
