import { API_BASE_URL, API_TOKEN } from './config';

export interface StationApiResponse {
  _id: string;
  name: string;
  location: string;
  description: string;
  category: string;
  stationType?: string;
  teamLead?: { _id: string; firstName?: string; lastName?: string; email?: string } | string;
  __v: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkstationsApiResponse {
  success: boolean;
  stations: StationApiResponse[];
}

export interface StationSummaryData {
  activeProjects: number;
  pendingProjects: number;
  pausedProjects: number;
  completedProjects: number;
  activeQuantity?: number;
  pendingQuantity?: number;
  pausedQuantity?: number;
  completedQuantity?: number;
  totalProjects: number;
  totalQuantity: number;
}

export interface StationTransferCounts {
  incoming: number;
  inProgress: number;
  paused?: number;
  completed: number;
}

export interface StationSummaryApiResponse extends StationApiResponse {
  teamLeads?: Array<{
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  }>;
  staff?: Array<{
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    role?: string;
    isActive?: boolean;
  }>;
  staffCount?: number;
  summary: StationSummaryData;
  counts: StationTransferCounts;
  totals: {
    totalProjects: number;
    totalQuantity: number;
  };
}

export interface WorkstationsSummaryResponse {
  success: boolean;
  stations: StationSummaryApiResponse[];
  overallTotals?: {
    totalStations: number;
    totalProjects: number;
    totalQuantity: number;
    incoming: number;
    inProgress: number;
    paused: number;
    completed: number;
  };
}

export async function fetchAllWorkstations(token?: string): Promise<WorkstationsApiResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/stations`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to fetch workstations: ${response.statusText}`
    );
  }

  return response.json();
}

export async function fetchWorkstationsSummary(
  token?: string
): Promise<WorkstationsSummaryResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/stations/summary`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to fetch workstations summary: ${response.statusText}`
    );
  }

  return response.json();
}

export interface StationByIdApiResponse {
  success: boolean;
  station: StationApiResponse;
}

export async function fetchStationById(
  stationId: string,
  token?: string
): Promise<StationByIdApiResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/stations/${stationId}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        errorData.error ||
        `Failed to fetch station: ${response.statusText}`
    );
  }
  return response.json();
}

export interface AssignStaffRequest {
  userId: string;
}

export interface AssignStaffResponse {
  success: boolean;
  message?: string;
}

export async function assignStaffToStation(
  stationId: string,
  userId: string,
  token?: string
): Promise<AssignStaffResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/stations/${stationId}/assign-staff`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to assign staff to station: ${response.statusText}`
    );
  }

  return response.json();
}

export interface AssignTeamLeadsRequest {
  userId: string;
  stationIds: string[];
}

export async function assignTeamLeads(
  userId: string,
  stationIds: string[],
  token?: string
): Promise<void> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/stations/assign-team-leads`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId, stationIds }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to assign team lead: ${response.statusText}`
    );
  }
}

export async function unassignTeamLeadFromStation(
  stationId: string,
  userId: string,
  token?: string
): Promise<void> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/stations/${stationId}/unassign-team-lead`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to unassign team lead from station: ${response.statusText}`
    );
  }
}

export async function unassignTeamLead(
  stationId: string,
  token?: string
): Promise<AssignStaffResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/stations/${stationId}/unassign-team-lead`,
    {
      method: 'POST',
      headers,
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to unassign team lead: ${response.statusText}`
    );
  }

  return response.json();
}

export async function unassignStaffFromStation(
  stationId: string,
  userId: string,
  token?: string
): Promise<AssignStaffResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/stations/${stationId}/unassign-staff`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to unassign staff from station: ${response.statusText}`
    );
  }

  return response.json();
}

/** Status aggregate from /api/projects/stations/activity/aggregated */
export interface ActivityStatusAggregate {
  count: number;
  totalQuantity: number;
}

/** One station's activity from stationsActivity[] */
export interface StationActivityItem {
  station: { id: string; name: string; location?: string; category?: string };
  aggregates: {
    NOT_STARTED?: ActivityStatusAggregate;
    ACTIVE?: ActivityStatusAggregate;
    PENDING?: ActivityStatusAggregate;
    PAUSED?: ActivityStatusAggregate;
    COMPLETED?: ActivityStatusAggregate;
    PRODUCTION_DONE?: ActivityStatusAggregate;
  };
  summary: {
    notStartedProjects?: number;
    activeProjects: number;
    pendingProjects: number;
    pausedProjects: number;
    completedProjects: number;
    productionDoneProjects?: number;
    notStartedQuantity?: number;
    activeQuantity?: number;
    [key: string]: number | undefined;
  };
  totals: { totalProjects: number; totalQuantity: number };
}

/** Response from /api/projects/stations/activity/aggregated */
export interface StationsActivityAggregatedResponse {
  success: boolean;
  stationsActivity: StationActivityItem[];
  overallAggregates?: Record<string, ActivityStatusAggregate>;
  overallTotals?: { totalProjects: number; totalQuantity: number };
}

/** Flattened activity for store (maps API status names to UI names) */
export interface StationActivityData {
  stationId: string;
  stationName?: string;
  /** Projects with status NOT_STARTED at this station (from aggregated activity). */
  notStarted: number;
  active: number;
  inProgress: number;
  completed: number;
  onHold: number;
  activeProjects: number;
  pausedProjects: number;
}

export async function fetchStationsActivityAggregated(
  token?: string
): Promise<StationsActivityAggregatedResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/projects/stations/activity/aggregated`,
    {
      method: 'GET',
      headers,
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to fetch stations activity: ${response.statusText}`
    );
  }

  return response.json();
}

export interface StationActivityByTransfersItem {
  station: { id: string; name: string; location?: string; category?: string; code?: string; teamLead?: any };
  counts: {
    incoming: number;
    inProgress: number;
    paused?: number;
    completed: number;
  };
  totals: {
    totalProjects: number;
  };
}

export interface StationsActivityByTransfersResponse {
  success: boolean;
  stationsActivity: StationActivityByTransfersItem[];
  overallTotals: {
    incoming: number;
    inProgress: number;
    completed: number;
    totalProjects: number;
  };
}

/** Raw activity response from /api/projects/stations/activity */
export interface StationRawActivityItem {
  station: { id: string; name: string; location?: string; category?: string };
  activity: {
    NOT_STARTED?: any[];
    ACTIVE: any[];
    PENDING: any[];
    PAUSED: any[];
    COMPLETED: any[];
    PRODUCTION_DONE?: any[];
  };
  totals: {
    NOT_STARTED?: number;
    ACTIVE: number;
    PENDING: number;
    PAUSED: number;
    COMPLETED: number;
    PRODUCTION_DONE?: number;
    TOTAL: number;
  };
}

export interface StationsActivityRawResponse {
  success: boolean;
  stationsActivity: StationRawActivityItem[];
  overallTotals?: {
    NOT_STARTED?: number;
    ACTIVE: number;
    PENDING: number;
    PAUSED: number;
    COMPLETED: number;
    PRODUCTION_DONE?: number;
    TOTAL: number;
  };
}

export async function fetchStationsActivityByTransfers(
  token?: string
): Promise<StationsActivityByTransfersResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/projects/stations/activity/transfers`,
    {
      method: 'GET',
      headers,
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to fetch stations activity by transfers: ${response.statusText}`
    );
  }

  return response.json();
}

export interface StationDashboardTransfer {
  id: string;
  projectId?: string | null;
  project: string | null;
  quantity: number;
  status: string;
  pendingApproval: boolean;
  createdAt: string;
  fromStation?: { id: string; name: string } | null;
  toStation?: { id: string; name: string } | null;
}

export interface StationDashboardResponse {
  success: boolean;
  /** Present when API buckets by design workflow (`designStatus`) vs transfers. */
  dashboardKind?: 'design' | 'production';
  station: {
    id: string;
    name: string;
    location: string | null;
    category: string | null;
    /** `design` | `production` — use with `/workstations` overview for workstation type. */
    stationType?: string | null;
    teamLead: { id: string; name?: string } | null;
  };
  projects: {
    incoming: any[];
    inProgress: any[];
    paused: any[];
    transferred: any[];
    completed: any[];
    /** Design dashboard only — `StationDesignStatus.REJECTED` bucket. */
    rejected?: any[];
  };
  counts: {
    incoming: number;
    inProgress: number;
    paused: number;
    transferred: number;
    completed: number;
    rejected?: number;
  };
  transfers: {
    incoming: StationDashboardTransfer[];
    outgoing: StationDashboardTransfer[];
  };
}

export interface StationsOverviewStation {
  id: string;
  name: string;
  location: string | null;
  category: string | null;
  stationType: string | null;
  teamLead: { id: string; name?: string | null } | null;
  teamLeads?: Array<{ id: string; name?: string | null }>;
  counts: {
    incoming: number;
    inProgress: number;
    paused: number;
    transferred: number;
    total: number;
  };
}

export interface StationsOverviewResponse {
  success: boolean;
  stations: StationsOverviewStation[];
}

export async function fetchStationsOverview(token?: string): Promise<StationsOverviewResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/projects/stations/overview`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch stations overview: ${response.statusText}`);
  }
  return response.json();
}

export type StationTransferStatusValue =
  | 'PENDING'
  | 'IN_TRANSIT'
  | 'RECEIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'TRANSFERRED';

/** One station entry inside a project's `stations[]` array on the pipeline response. */
export interface StationProjectStationRow {
  stationId: string;
  stationName: string | null;
  stationType: string | null;
  stationIndex: number;
  transferStatus: StationTransferStatusValue;
  quantityIn: number;
  quantityTransferred: number;
  quantityRemaining: number;
  quantityInTransit: number;
}

/** One project in the pipeline response, with the full list of stations it flows through. */
export interface StationProjectRow {
  projectId: string;
  projectName: string | null;
  projectCode: string | null;
  projectStatus: string | null;
  quantity: number | null;
  quantityOrdered: number | null;
  startDate: string | null;
  deadline: string | null;
  clientName: string | null;
  projectType: string | null;
  stations: StationProjectStationRow[];
}

export interface StationProjectsFlatResponse {
  success: boolean;
  stationId: string;
  data: StationProjectRow[];
  totalCount: number;
  page: number;
  limit: number;
}

export async function fetchStationPipelineProjects(
  stationId: string,
  token?: string,
  options: { project?: string; page?: number; limit?: number } = {},
): Promise<StationProjectsFlatResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const params = new URLSearchParams();
  if (options.project) params.set('project', options.project);
  if (options.page) params.set('page', String(options.page));
  params.set('limit', String(options.limit ?? 20));
  const qs = params.toString();

  const response = await fetch(
    `${API_BASE_URL}/api/transfers/metrics/stations/${stationId}/projects${qs ? `?${qs}` : ''}`,
    { method: 'GET', headers },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch station pipeline projects: ${response.statusText}`,
    );
  }
  return response.json();
}

export async function fetchStationDashboard(
  stationId: string,
  token?: string
): Promise<StationDashboardResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/transfers/metrics/stations/${stationId}/projects`,
    { method: 'GET', headers }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch station dashboard: ${response.statusText}`);
  }
  return response.json();
}

export interface StationDesignStatusProject {
  id: string;
  projectName: string;
  projectCode: string | null;
  assignedTo: Array<{ id: string; firstName: string | null; lastName: string | null }>;
  startDate: string | null;
  endDate: string | null;
  designStatus: string | null;
  projectStatus: string;
}

export interface StationDesignStatusesResponse {
  success: boolean;
  stationId: string;
  count: number;
  projects: StationDesignStatusProject[];
}

export async function fetchStationDesignStatuses(
  stationId: string,
  token?: string
): Promise<StationDesignStatusesResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/projects/station/${stationId}/design-status`,
    { method: 'GET', headers }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch station design statuses: ${response.statusText}`);
  }
  return response.json();
}

export async function fetchStationsActivityRaw(
  token?: string
): Promise<StationsActivityRawResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/projects/stations/activity`,
    {
      method: 'GET',
      headers,
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as any).message ||
        `Failed to fetch stations activity: ${response.statusText}`
    );
  }

  return response.json();
}
