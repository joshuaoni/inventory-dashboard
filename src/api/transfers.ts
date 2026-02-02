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
