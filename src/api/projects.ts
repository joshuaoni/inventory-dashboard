import type { TransferApiResponse } from './transfers';
import { API_BASE_URL, API_TOKEN, STAGING_API_BASE_URL } from './config';

/**
 * Design-phase routing: sequential handoffs via transfers vs parallel lanes until all design stations complete.
 */
export type DesignWorkflowMode = 'TRANSFER_REQUIRED' | 'INDEPENDENT';

export const DESIGN_WORKFLOW_MODE = {
  TRANSFER_REQUIRED: 'TRANSFER_REQUIRED' as const,
  INDEPENDENT: 'INDEPENDENT' as const,
};

export interface ProjectApiResponse {
  _id: string;
  projectName: string;
  projectCode?: string;
  designStarted?: boolean;
  designStartedAt?: string | null;
  description?: string;
  projectType?: string;
  clientName?: string;
  clientDetails?: string;
  quantity?: number;
  /** Quantity ordered (same as quantity). */
  quantityOrdered?: number;
  /** Quantity produced (set when status reaches PRODUCTION_DONE, COMPLETED, or DELIVERED). */
  quantityProduced?: number;
  /** Quantity delivered to customer (set when status is DELIVERED). */
  quantityDelivered?: number;
  /** Tag: PROTOTYPE or MASS_PRODUCTION (single classification). */
  projectTag?: 'PROTOTYPE' | 'MASS_PRODUCTION';
  /** Components tag: UV Print/Sticker, Nameplate, Box, Carton, Acrylic. */
  components?: string[];
  /** Response sometimes nests under tags. */
  tags?: { projectTag?: string; projectType?: string; components?: string[] };
  /** Category IDs or populated category objects (when populated: { _id, name?, slug? }). */
  categories?: string[] | Array<{ _id: string; name?: string; slug?: string }>;
  /** Design projects: sequential transfers vs parallel independent design stations. */
  designWorkflowMode?: DesignWorkflowMode;
  stations?: Array<{
    station: string | { _id: string; name: string; stationType?: string };
    index: number;
    quantity?: number;
    /** Legacy format: array of user objects directly on the station. */
    assignedTo?: Array<{
      _id: string;
      firstName?: string;
      lastName?: string;
      email?: string;
    }>;
    /** Prisma format: join table rows returned by PROJECT_LIST_API_INCLUDE. */
    assignees?: Array<{
      user: {
        id: string;
        firstName?: string;
        lastName?: string;
        email?: string;
      };
    }>;
    dueDate?: string;
    startDate?: string;
    estimatedDays?: number;
    designStatus?: string;
  }>;
  processes?: string[];
  startDate?: string;
  deadline?: string;
  /** Backend enum (uppercase); UI maps via `mapApiProjectStatusToDisplay`. */
  status?:

    | 'NOT_STARTED'
    | 'ACTIVE'
    | 'PENDING'
    | 'PAUSED'
    | 'COMPLETED'
    | 'PRODUCTION_DONE'
    | 'DELIVERED'
    | 'ARCHIVED';

  createdAt?: string;
  updatedAt?: string;
  createdBy?: string | { _id: string; firstName?: string; lastName?: string };
  /** True when project is design-only and has been marked production ready (awaiting production workstation assignment). */
  productionRequired?: boolean;
  pauseRequest?: {
    requestedBy:
      | { _id: string; firstName?: string; lastName?: string; email?: string }
      | string;
    requestedAt: string;
    stationId?: { _id: string; name?: string } | string;
    reason?: string;
  };
  /** Quantity currently at the station (injected by getStationDashboard). */
  quantityAtStation?: number;
}

export interface ProjectsApiResponse {
  success?: boolean;
  projects?: ProjectApiResponse[];
  data?: ProjectApiResponse[];
}

/** Backend component options for create project */
export type ProjectComponentOption =
  | 'UV Print/Sticker'
  | 'Nameplate'
  | 'Box'
  | 'Carton'
  | 'Acrylic';

export interface CreateProjectRequest {
  projectName: string;
  description?: string;
  quantity?: number;
  /** Tag: PROTOTYPE or MASS_PRODUCTION */
  projectTag?: 'PROTOTYPE' | 'MASS_PRODUCTION';
  /** Components: UV Print/Sticker, Nameplate, Box, Carton, Acrylic */
  components?: ProjectComponentOption[];
  stations?: Array<{
    station: string;
    index: number;
    dueDate?: string;
    startDate?: string;
    estimatedDays?: number;
    assignedTo?: string | string[];
  }>;
  startDate?: string;
  deadline?: string;
  /** Backend expects INTERNAL or CLIENT */
  projectType?: 'INTERNAL' | 'CLIENT';
  /** When multiple design workstations are selected: parallel vs sequential design phase. */
  designWorkflowMode?: DesignWorkflowMode;
}

export interface CreateProjectResponse {
  success?: boolean;
  message?: string;
  project?: ProjectApiResponse;
  data?: ProjectApiResponse;
}

export interface DashboardStats {
  totalProjects: number;
  completedProjects: number;
  pausedProjects: number;
  overdueProjects: number;
  deliveredProjects: number;
  unitsInPipeline: number;
  pendingTransfers: number;
  totalWorkstations: number;
  totalPersonnel: number;
  transferApprovalRate: number | null;
  transfers: {
    submitted: number;
    rejected: number;
    pending: number;
    approved: number;
  };
}

/** GET /api/projects/dashboard-stats — lightweight KPI aggregation for the admin dashboard. */
export async function fetchDashboardStats(token?: string): Promise<DashboardStats> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const response = await fetch(`${API_BASE_URL}/api/projects/dashboard-stats`, {
    method: 'GET',
    headers,
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch dashboard stats: ${response.statusText}`);
  }
  const data = await response.json();
  return data.stats as DashboardStats;
}

/** GET /api/projects/personnel/me — projects where the logged-in user is assigned to at least one station. */
export async function fetchProjectsByPersonnel(token?: string): Promise<ProjectsApiResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  const response = await fetch(`${API_BASE_URL}/api/projects/personnel/me`, {
    method: 'GET',
    headers,
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch assigned projects: ${response.statusText}`);
  }
  return response.json();
}

export async function fetchAllProjects(
  token?: string,
  params?: { hasPauseRequest?: boolean }
): Promise<ProjectsApiResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const query = new URLSearchParams();
  if (params?.hasPauseRequest != null) {
    query.set('hasPauseRequest', String(params.hasPauseRequest));
  }
  const qs = query.toString();

  const response = await fetch(`${API_BASE_URL}/api/projects${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch projects: ${response.statusText}`
    );
  }

  return response.json();
}

export async function createProject(
  data: CreateProjectRequest,
  token?: string
): Promise<CreateProjectResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }


  const response = await fetch(`${API_BASE_URL}/api/projects`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to create project: ${response.statusText}`
    );
  }

  return response.json();
}

export interface ProjectByIdApiResponse {
  success?: boolean;
  project?: ProjectApiResponse;
}

export async function fetchProjectById(
  projectId: string,
  token?: string
): Promise<ProjectByIdApiResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    if (response.status === 404) {
      return { success: false };
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch project: ${response.statusText}`
    );
  }

  return response.json();
}

export interface UpdateProjectRequest {
  projectName?: string;
  description?: string;
  projectType?: 'INTERNAL' | 'CLIENT';
  clientName?: string;
  clientDetails?: string;
  quantity?: number;
  projectTag?: 'PROTOTYPE' | 'MASS_PRODUCTION';
  /** Sent list replaces the server value (including `[]` to clear). */
  components?: ProjectComponentOption[];
  stations?: Array<{
    station: string;
    index: number;
    dueDate?: string;
    startDate?: string;
    estimatedDays?: number;
    assignedTo?: string | string[];
  }>;
  startDate?: string;
  deadline?: string;
  designWorkflowMode?: DesignWorkflowMode;
  /** Explicitly preserve or clear the production-required flag to prevent backend side-effects. */
  productionRequired?: boolean;
}

export interface UpdateProjectResponse {
  success?: boolean;
  message?: string;
  project?: ProjectApiResponse;
}

export async function updateProject(
  projectId: string,
  data: UpdateProjectRequest,
  token?: string
): Promise<UpdateProjectResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to update project: ${response.statusText}`
    );
  }

  return response.json();
}

export interface UpdateProjectQuantitiesRequest {
  quantity?: number;
  totalQuantity?: number;
  stationQuantities?: Array<{ stationId: string; quantity: number }>;
}

/** PATCH /api/projects/:id/quantities — total and/or per production station quantities. */
export async function updateProjectQuantities(
  projectId: string,
  data: UpdateProjectQuantitiesRequest,
  token?: string
): Promise<UpdateProjectResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/quantities`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify(data),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to update project quantities: ${response.statusText}`
    );
  }

  return response.json();
}

export interface StartProjectAtStationResponse {
  success: boolean;
  message?: string;
}

export interface StartDesignProjectResponse {
  success: boolean;
  message?: string;
  project?: ProjectApiResponse;
}

export async function startProjectAtStation(
  projectId: string,
  stationId: string,
  token?: string
): Promise<StartProjectAtStationResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/start-at-station`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ stationId }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to start job at station: ${response.statusText}`
    );
  }

  return response.json();
}

export async function startDesignProject(
  projectId: string,
  token?: string
): Promise<StartDesignProjectResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}/start-design`, {
    method: 'POST',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to start design project: ${response.statusText}`
    );
  }

  return response.json();
}

export interface DeleteProjectResponse {
  success?: boolean;
  message?: string;
}

export async function deleteProject(
  projectId: string,
  token?: string
): Promise<DeleteProjectResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/${projectId}`, {
    method: 'DELETE',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as any).message ||
        `Failed to delete project: ${response.statusText}`
    );
  }

  return response.json();
}

export interface ProjectsByStationApiResponse {
  success: boolean;
  projects: ProjectApiResponse[];
  stationId: string;
  count: number;
}

export interface PendingJobApiResponse {
  project: ProjectApiResponse;
  station: { id: string; name: string };
  stationId: string;
  incomingTransfers: TransferApiResponse[];
}

export interface PendingJobsApiResponse {
  success: boolean;
  pendingJobs: PendingJobApiResponse[];
  count?: number;
}

export interface DesignProjectsNotStartedApiResponse {
  success: boolean;
  projects: ProjectApiResponse[];
  count?: number;
}

export interface PendingProductionJobsApiResponse {
  success: boolean;
  projects: ProjectApiResponse[];
  count?: number;
}

export async function fetchProjectsByStation(
  stationId: string,
  token?: string
): Promise<ProjectsByStationApiResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/projects/station/${stationId}`,
    {
      method: 'GET',
      headers,
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to fetch projects by station: ${response.statusText}`
    );
  }

  return response.json();
}

export async function fetchPendingJobs(
  token?: string
): Promise<PendingJobsApiResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/pending-jobs`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch pending jobs: ${response.statusText}`
    );
  }

  return response.json();
}

export async function fetchDesignProjectsNotStarted(
  token?: string
): Promise<DesignProjectsNotStartedApiResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/design/not-started`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to fetch design projects not started: ${response.statusText}`
    );
  }

  return response.json();
}

export async function fetchPendingProductionJobs(
  token?: string
): Promise<PendingProductionJobsApiResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/projects/pending-production-jobs`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to fetch pending production jobs: ${response.statusText}`
    );
  }

  return response.json();
}

// ── Pause project endpoints ──

export interface PauseProjectResponse {
  success: boolean;
  message?: string;
  project?: ProjectApiResponse;
}

export async function requestPauseProject(
  projectId: string,
  stationId: string,
  reason?: string,
  token?: string
): Promise<PauseProjectResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/request-pause`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ stationId, reason: reason || undefined }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to request pause');
  }
  return response.json();
}

export async function approvePauseProject(
  projectId: string,
  token?: string
): Promise<PauseProjectResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/approve-pause`,
    { method: 'POST', headers }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to approve pause');
  }
  return response.json();
}

export async function resumeProject(
  projectId: string,
  token?: string
): Promise<PauseProjectResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/resume`,
    { method: 'POST', headers }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to resume project');
  }
  return response.json();
}

export interface DeliverProjectResponse {
  success?: boolean;
  message?: string;
  project?: ProjectApiResponse;
}

/** Mark project as delivered (manager or admin only). */
export async function deliverProject(
  projectId: string,
  quantityDelivered: number,
  token?: string
): Promise<DeliverProjectResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/deliver`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ quantityDelivered }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message ||
        `Failed to mark project as delivered: ${response.statusText}`
    );
  }
  return response.json();
}

export async function rejectPauseProject(
  projectId: string,
  reason?: string,
  token?: string
): Promise<PauseProjectResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/reject-pause`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ reason: reason || undefined }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to reject pause');
  }
  return response.json();
}

/**
 * Admin only. PATCH /api/projects/:id/mark-design-complete
 * Sets design phase complete when every design workstation has an accepted latest review.
 * Idempotent if already marked complete.
 */
export async function markDesignProcessComplete(
  projectId: string,
  token?: string
): Promise<UpdateProjectResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/mark-design-complete`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify({}),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
        'Failed to mark design process complete'
    );
  }
  return response.json();
}

// ── Archive (project lifecycle) ──

export async function archiveProject(
  projectId: string,
  token?: string
): Promise<PauseProjectResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/archive`,
    { method: 'POST', headers }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to archive project');
  }
  return response.json();
}

/** Station entry for add-production-stations (optional start/due dates and staff per station). */
export interface AddProductionStationEntry {
  station: string;
  index: number;
  startDate?: string;
  dueDate?: string;
  assignedTo?: string | string[];
}

/** Add production workstations to a design project (Ready for production). PATCH add-production-stations. */
export async function addProductionStationsToProject(
  projectId: string,
  stationIdsOrEntries: string[] | AddProductionStationEntry[],
  token?: string
): Promise<UpdateProjectResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const stations: AddProductionStationEntry[] = stationIdsOrEntries.length === 0
    ? []
    : typeof stationIdsOrEntries[0] === 'string'
      ? (stationIdsOrEntries as string[]).map((id, index) => ({ station: id, index }))
      : (stationIdsOrEntries as AddProductionStationEntry[]);

  const response = await fetch(
    `${API_BASE_URL}/api/projects/${projectId}/add-production-stations`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ stations }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || 'Failed to add production stations to project'
    );
  }
  return response.json();
}

/**
 * Mark a design project as production ready (sets productionRequired flag without adding stations).
 * Backend endpoint: PATCH /api/projects/:id/mark-production-ready
 */
export async function markProjectProductionReady(
  projectId: string,
  token?: string
): Promise<UpdateProjectResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${STAGING_API_BASE_URL}/api/projects/${projectId}/mark-production-ready`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify({}),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
        'Failed to mark project as production ready'
    );
  }
  return response.json();
}

export interface PeriodReportResponse {
  success: boolean;
  report: {
    range: {
      period: string;
      start: string;
      end: string;
      days: number;
    };
    filters: {
      status: string | null;
    };
    headerStats: {
      totalProjects: number;
      overdueProjects: number;
      pendingTransfers: number;
      transferApprovals: number;
    };
    personnel: {
      active: number;
      total: number;
    };
    periodSummary: {
      newProjects: number;
      designsApproved: number;
      transferApprovalsProcessed: number;
      projectsBecameOverdue: number;
    };
    needsAttention: {
      overdueInPeriod: {
        count: number;
        projects: string[];
      };
      designsAwaitingApproval48h: {
        count: number;
        projects: string[];
      };
      idleProjects3Days: {
        count: number;
        projects: Array<{ name: string; idleDays: number }>;
      };
      transfersNotAcknowledged24h: {
        count: number;
      };
    };
    designWorkstation: {
      submitted: number;
      rejected: number;
      pendingApprovals: number;
      approved: number;
    };
    transferUpdates: {
      submitted: number;
      rejected: number;
      pendingApprovals: number;
      approved: number;
    };
  };
}

export interface PeriodReportFilters {
  period?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
}

export async function fetchPeriodReport(
  token?: string,
  filters?: PeriodReportFilters,
): Promise<PeriodReportResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const params = new URLSearchParams();
  if (filters?.period) params.set('period', filters.period);
  if (filters?.startDate) params.set('startDate', filters.startDate);
  if (filters?.endDate) params.set('endDate', filters.endDate);
  if (filters?.status) params.set('status', filters.status);
  const qs = params.toString();
  const url = `${API_BASE_URL}/api/projects/period-report${qs ? `?${qs}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers,
  });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch period report: ${response.statusText}`);
  }
  return response.json();
}
