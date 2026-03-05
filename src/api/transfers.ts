import { API_BASE_URL, API_TOKEN } from './config';

/** Transfer order status (from API docs) */
export type TransferStatus =
  | 'PENDING'
  | 'IN_TRANSIT'
  | 'PAUSED'
  | 'RECEIVED'
  | 'COMPLETED'
  | 'REJECTED';

export interface TransferProjectRef {
  _id: string;
  projectName?: string;
  projectCode?: string;
}

export interface TransferStationRef {
  _id: string;
  name?: string;
  code?: string;
}

export interface TransferApiResponse {
  _id: string;
  project: string | TransferProjectRef;
  fromStation?: string | TransferStationRef;
  toStation: string | TransferStationRef;
  quantity: number;
  reason?: string;
  status: TransferStatus;
  quality?: number;
  pausedQuantity?: number;
  createdBy?: string | { _id: string; firstName?: string; lastName?: string };
  receivedBy?: string | null;
  receivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  // Some backends may include an explicit boolean flag for
  // "this transfer is still awaiting approval" before it
  // should appear as Incoming at the target station.
  // We keep these optional so we don't break when the
  // exact field name changes backend-side.
  pendingTransfer?: boolean;
  pendingApproval?: boolean;
  isPendingApproval?: boolean;
  isPendingTransfer?: boolean;
}

export interface TransfersListResponse {
  success: boolean;
  transfers: TransferApiResponse[];
}

export interface CreateTransferRequest {
  project: string;
  fromStation?: string;
  toStation: string;
  quantity: number;
  reason?: string;
}

export interface CreateTransferResponse {
  success: boolean;
  transfer: TransferApiResponse;
}

export interface GetTransfersParams {
  status?: TransferStatus;
  fromStation?: string;
  toStation?: string;
}

export async function fetchTransfers(
  params?: GetTransfersParams,
  token?: string
): Promise<TransfersListResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set('status', params.status);
  if (params?.fromStation) searchParams.set('fromStation', params.fromStation);
  if (params?.toStation) searchParams.set('toStation', params.toStation);
  const query = searchParams.toString();
  const url = `${API_BASE_URL}/api/transfers${query ? `?${query}` : ''}`;

  const response = await fetch(url, { method: 'GET', headers });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || errorData.message || `Failed to fetch transfers: ${response.statusText}`
    );
  }
  return response.json();
}

export async function createTransfer(
  data: CreateTransferRequest,
  token?: string
): Promise<CreateTransferResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/transfers`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || errorData.message || `Failed to create transfer: ${response.statusText}`
    );
  }
  return response.json();
}

export interface ReceiveTransferResponse {
  success: boolean;
  transfer: TransferApiResponse;
}

export async function receiveTransfer(
  transferId: string,
  token?: string
): Promise<ReceiveTransferResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/transfers/${transferId}/receive`, {
    method: 'POST',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || errorData.message || `Failed to receive transfer: ${response.statusText}`
    );
  }
  return response.json();
}

export interface RejectTransferResponse {
  success: boolean;
  transfer: TransferApiResponse;
}

export async function rejectTransfer(
  transferId: string,
  token?: string,
  reason?: string
): Promise<RejectTransferResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/transfers/${transferId}/reject`, {
    method: 'POST',
    headers,
    body: JSON.stringify(reason != null && reason !== '' ? { reason } : {}),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || errorData.message || `Failed to reject transfer: ${response.statusText}`
    );
  }
  return response.json();
}

export async function fetchTransfersByProject(
  projectId: string,
  token?: string
): Promise<TransfersListResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/transfers/project/${projectId}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.error || errorData.message || `Failed to fetch transfers for project: ${response.statusText}`
    );
  }
  return response.json();
}

/**
 * Helper to detect whether a transfer is still awaiting
 * approval and therefore should NOT yet count as an
 * "Incoming" transfer at the target workstation.
 *
 * The backend exposes a boolean flag; we defensively
 * support several common field names so that the UI
 * keeps working if the exact name varies slightly.
 */
export function isTransferAwaitingApproval(transfer: TransferApiResponse): boolean {
  const t = transfer as unknown as {
    pendingTransfer?: boolean;
    pendingApproval?: boolean;
    isPendingApproval?: boolean;
    isPendingTransfer?: boolean;
  };

  if (typeof t.pendingTransfer === 'boolean') return t.pendingTransfer;
  if (typeof t.pendingApproval === 'boolean') return t.pendingApproval;
  if (typeof t.isPendingApproval === 'boolean') return t.isPendingApproval;
  if (typeof t.isPendingTransfer === 'boolean') return t.isPendingTransfer;

  return false;
}

/** Display name for transfer project */
export function getTransferProjectName(t: TransferApiResponse): string {
  const p = t.project;
  if (typeof p === 'object' && p?.projectName) return p.projectName;
  if (typeof p === 'object' && p?.projectCode) return p.projectCode;
  return typeof p === 'string' ? p : '—';
}

/** Display name for station ref */
export function getTransferStationName(s: string | TransferStationRef | undefined): string {
  if (!s) return '—';
  if (typeof s === 'object' && s?.name) return s.name;
  return typeof s === 'string' ? s : '—';
}

/** Display name for transfer creator */
export function getTransferCreatedByName(t: TransferApiResponse): string {
  const u = t.createdBy;
  if (!u) return '—';
  if (typeof u === 'string') return u;
  const parts = [u.firstName, u.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : '—';
}

/** Wait time stats by receiving station (for dashboard chart) */
export interface WaitTimeStationRow {
  stationId: string;
  stationName: string;
  averageWaitTimeHours: number;
  totalTransfers: number;
}

export interface WaitTimeStatsResponse {
  success: boolean;
  byStation: WaitTimeStationRow[];
  from: string | null;
  to: string | null;
}

export async function fetchWaitTimeStats(
  params: { from?: string; to?: string; projectId?: string },
  token?: string
): Promise<WaitTimeStatsResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  const searchParams = new URLSearchParams();
  if (params.from) searchParams.set('from', params.from);
  if (params.to) searchParams.set('to', params.to);
  if (params.projectId) searchParams.set('projectId', params.projectId);
  const query = searchParams.toString();
  const response = await fetch(
    `${API_BASE_URL}/api/transfers/wait-time-stats${query ? `?${query}` : ''}`,
    { method: 'GET', headers }
  );
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch wait time stats: ${response.statusText}`
    );
  }
  return response.json();
}
