import { create } from 'zustand';
import {
  getCurrentUser,
  loginUser,
  registerUser,
  resetPassword as resetPasswordApi,
  forgotPassword as forgotPasswordApi,
  logoutUser as logoutUserApi,
  type CurrentUserData,
  type LoginRequest,
  type LoginResponse,
  type RegisterRequest,
  type RegisterResponse,
  type ResetPasswordRequest,
  type ForgotPasswordRequest,
} from '../api/auth';
import { clearPersistedQueryCache } from '../lib/queryPersistence';
import { queryClient } from '../lib/queryClient';

const AUTH_TOKEN_KEY = 'authToken';

function getStoredToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

interface AuthStore {
  // State
  token: string | null;
  currentUserProfile: CurrentUserData | null;
  isLoading: boolean;
  isLoadingProfile: boolean;
  error: string | null;
  profileError: string | null;
  isRegistered: boolean;

  // Actions
  setToken: (token: string | null) => void;
  login: (data: LoginRequest) => Promise<LoginResponse>;
  register: (data: RegisterRequest) => Promise<RegisterResponse>;
  resetPassword: (data: ResetPasswordRequest) => Promise<void>;
  forgotPassword: (data: ForgotPasswordRequest) => Promise<void>;
  logout: () => Promise<void>;
  fetchCurrentUser: (token?: string) => Promise<void>;
  clearError: () => void;
  clearProfile: () => void;
  resetRegistration: () => void;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  token: getStoredToken(),
  currentUserProfile: null,
  isLoading: false,
  isLoadingProfile: false,
  error: null,
  profileError: null,
  isRegistered: false,

  setToken: (token) => {
    set({ token });
    if (token) {
      try {
        localStorage.setItem(AUTH_TOKEN_KEY, token);
      } catch {
        // ignore
      }
    } else {
      try {
        localStorage.removeItem(AUTH_TOKEN_KEY);
      } catch {
        // ignore
      }
    }
  },

  login: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const response = await loginUser(data);
      const token = response.token ?? null;
      if (token) {
        try {
          localStorage.setItem(AUTH_TOKEN_KEY, token);
        } catch {
          // ignore
        }
        set({ token, isLoading: false, error: null });
      } else {
        set({ isLoading: false, error: null });
      }
      return response;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Login failed';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  register: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const response = await registerUser(data);
      set({ isLoading: false, isRegistered: true, error: null });
      return response;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Registration failed';
      set({ isLoading: false, error: message, isRegistered: false });
      throw err;
    }
  },

  resetPassword: async (data) => {
    set({ isLoading: true, error: null });
    try {
      await resetPasswordApi(data);
      set({ isLoading: false, error: null });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Password reset failed';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  forgotPassword: async (data) => {
    set({ isLoading: true, error: null });
    try {
      await forgotPasswordApi(data);
      set({ isLoading: false, error: null });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to send password reset link';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  logout: async () => {
    const { token } = get();
    try {
      if (token) {
        await logoutUserApi(token);
      }
    } catch {
      // Continue with local logout
    } finally {
      try {
        localStorage.removeItem(AUTH_TOKEN_KEY);
      } catch {
        // ignore
      }
      await clearPersistedQueryCache();
      queryClient.clear();
      set({
        token: null,
        currentUserProfile: null,
        error: null,
        profileError: null,
      });
    }
  },

  fetchCurrentUser: async (token?: string) => {
    const t = token ?? get().token ?? undefined;
    set({ isLoadingProfile: true, profileError: null });
    try {
      const response = await getCurrentUser(t);
      set({
        currentUserProfile: response.user,
        isLoadingProfile: false,
        profileError: null,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to fetch user profile';
      set({
        profileError: message,
        isLoadingProfile: false,
      });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
  clearProfile: () => set({ currentUserProfile: null, profileError: null }),
  resetRegistration: () => set({ isRegistered: false, error: null }),
}));
