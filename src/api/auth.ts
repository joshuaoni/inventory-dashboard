export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: "STAFF";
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

/** `GET /me` returns `id` for entities; we normalize to both `id` and `_id` (same value) for existing UI code. */
export interface CurrentUserData {
  id: string;
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "STAFF" | "MANAGER" | "ADMIN";
  department?: {
    id: string;
    _id: string;
    name: string;
    code?: string;
    description?: string;
    createdAt?: string;
    updatedAt?: string;
    __v?: number;
  } | null;
  /**
   * Flat list of assigned workstations (name/location on the row).
   * New API: `[{ station: { id, name, ... } }]` — we flatten in `getCurrentUser`.
   */
  stations?: Array<{
    id: string;
    _id: string;
    name: string;
    location?: string;
    description?: string;
    category?: string;
    stationType?: string;
    code?: string | null;
  }>;
  /** Stations where this user is the team lead (backend sets Station.teamLead = user). */
  leadingStations?: Array<{
    id: string;
    _id: string;
    name: string;
    location?: string;
    description?: string;
    category?: string;
    stationType?: string;
    code?: string;
  }>;
  /**
   * Projects where the user is assigned; shape follows API (assignees, nested `station` with `id`, etc.).
   * We at least set `id` and `_id` on each project in `getCurrentUser`.
   */
  assignedProjects?: Array<{
    id: string;
    _id: string;
    projectName: string;
    [k: string]: unknown;
  }>;
  departments?: Array<{
    id: string;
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

import { API_BASE_URL, API_TOKEN } from "./config";

/**
 * Resolves a stable string id from API objects that use either `id` or `_id`.
 * After `getCurrentUser`, the profile uses both fields (same value).
 */
export function entityId(
  o: { _id?: string; id?: string } | null | undefined,
): string {
  if (o == null) return "";
  return String(o.id ?? o._id ?? "");
}

type UnknownRecord = Record<string, unknown>;

function isStationWrapperRow(
  o: unknown,
): o is { station: UnknownRecord; [k: string]: unknown } {
  return (
    o !== null &&
    typeof o === "object" &&
    "station" in o &&
    (o as { station: unknown }).station !== null &&
    typeof (o as { station: unknown }).station === "object"
  );
}

/** New API: `[{ station: { id, name, ... } }]`; legacy: flat rows with `id` / `_id`. */
function normalizeStationsField(list: unknown): CurrentUserData["stations"] {
  if (!Array.isArray(list) || list.length === 0) return undefined;
  const first = list[0];
  if (isStationWrapperRow(first)) {
    const out: NonNullable<CurrentUserData["stations"]> = [];
    for (const item of list) {
      if (!isStationWrapperRow(item)) continue;
      const st = item.station;
      const id = entityId(st as { _id?: string; id?: string });
      if (!id) continue;
      out.push({
        id,
        _id: id,
        name: String((st as { name?: string }).name ?? ""),
        location: (st as { location?: string }).location,
        description: (st as { description?: string }).description,
        category: (st as { category?: string }).category,
        stationType: (st as { stationType?: string }).stationType,
        code: (st as { code?: string | null }).code ?? null,
      });
    }
    return out.length ? out : undefined;
  }
  const out: NonNullable<CurrentUserData["stations"]> = [];
  for (const s of list) {
    if (s === null || typeof s !== "object") continue;
    const o = s as UnknownRecord & { _id?: string; id?: string };
    const id = entityId(o);
    if (!id) continue;
    out.push({ ...o, id, _id: id } as NonNullable<
      CurrentUserData["stations"]
    >[number]);
  }
  return out.length ? out : undefined;
}

function normalizeLeadingStationsField(
  list: unknown,
): CurrentUserData["leadingStations"] {
  if (!Array.isArray(list) || list.length === 0) return undefined;
  if (isStationWrapperRow(list[0])) {
    return normalizeStationsField(list) as CurrentUserData["leadingStations"];
  }
  const out: NonNullable<CurrentUserData["leadingStations"]> = [];
  for (const s of list) {
    if (s === null || typeof s !== "object") continue;
    const o = s as UnknownRecord & { _id?: string; id?: string; code?: string };
    const id = entityId(o);
    if (!id) continue;
    out.push({
      ...o,
      id,
      _id: id,
      name: String((o as { name?: string }).name ?? ""),
      code: o.code,
    } as NonNullable<CurrentUserData["leadingStations"]>[number]);
  }
  return out.length ? out : undefined;
}

function normalizeCurrentUserData(raw: UnknownRecord): CurrentUserData {
  const userRow = raw as { id?: string; _id?: string; [k: string]: unknown };
  const uid =
    entityId(userRow) ||
    (userRow._id as string) ||
    (userRow.id as string) ||
    "";
  const next: UnknownRecord = { ...raw, id: uid, _id: uid };

  if (userRow.department && typeof userRow.department === "object") {
    const d = userRow.department as {
      id?: string;
      _id?: string;
      [k: string]: unknown;
    };
    const did = entityId(d);
    if (did) {
      next.department = { ...d, id: did, _id: did };
    }
  } else if (userRow.department === null) {
    next.department = null;
  }

  if (userRow.stations !== undefined) {
    next.stations = normalizeStationsField(userRow.stations);
  }
  if (userRow.leadingStations !== undefined) {
    next.leadingStations = normalizeLeadingStationsField(
      userRow.leadingStations,
    );
  }

  if (Array.isArray(userRow.assignedProjects)) {
    next.assignedProjects = userRow.assignedProjects
      .filter(
        (p): p is Record<string, unknown> =>
          p !== null && typeof p === "object",
      )
      .map((pr) => {
        const pid =
          entityId(pr) || (pr._id as string) || (pr.id as string) || "";
        return { ...pr, _id: pid, id: pid };
      }) as CurrentUserData["assignedProjects"];
  }

  if (Array.isArray(userRow.departments)) {
    next.departments = userRow.departments.map((d) => {
      if (d === null || typeof d !== "object") return d;
      const drow = d as { id?: string; _id?: string; [k: string]: unknown };
      const did = entityId(drow);
      return { ...drow, id: did, _id: did };
    });
  }

  return next as unknown as CurrentUserData;
}

export async function registerUser(
  data: RegisterRequest,
): Promise<RegisterResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      password: data.password,
      role: data.role,
      department: data.department || "",
      stations: data.stations || [],
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    // Prefer detailed validation errors from backend (e.g. password length)
    const validationMessage =
      Array.isArray((errorData as any).errors) &&
      (errorData as any).errors.length > 0
        ? (errorData as any).errors.map((e: any) => e.msg).join(", ")
        : undefined;

    throw new Error(
      validationMessage ||
        (errorData as any).message ||
        `Registration failed: ${response.statusText}`,
    );
  }

  return response.json();
}

export async function loginUser(data: LoginRequest): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: data.email,
      password: data.password,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Login failed: ${response.statusText}`,
    );
  }

  return response.json();
}

export async function resetPassword(
  data: ResetPasswordRequest,
): Promise<ResetPasswordResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      token: data.token,
      newPassword: data.newPassword,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Password reset failed: ${response.statusText}`,
    );
  }

  return response.json();
}

export async function forgotPassword(
  data: ForgotPasswordRequest,
): Promise<ForgotPasswordResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: data.email,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to send password reset link: ${response.statusText}`,
    );
  }

  return response.json();
}

export async function getCurrentUser(
  token?: string,
): Promise<CurrentUserResponse> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: "GET",
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to fetch user profile: ${response.statusText}`,
    );
  }

  const data = (await response.json()) as {
    success: boolean;
    user: UnknownRecord;
  };
  return {
    success: data.success,
    user: normalizeCurrentUserData(data.user),
  };
}

export interface DeleteUserAccountResponse {
  message?: string;
}

export async function deleteUserAccount(
  userId: string,
  token?: string,
): Promise<DeleteUserAccountResponse> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/delete-account`, {
    method: "DELETE",
    headers,
    body: JSON.stringify({ userId }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as any).message ||
        `Failed to delete user: ${response.statusText}`,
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
    "Content-Type": "application/json",
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
    method: "POST",
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Logout failed: ${response.statusText}`,
    );
  }

  return response.json();
}
