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

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://inventory.createyourmeta-iv.com';
const API_TOKEN = import.meta.env.VITE_API_TOKEN;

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
    throw new Error(
      errorData.message || `Registration failed: ${response.statusText}`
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
