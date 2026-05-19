import { API_BASE_URL, API_TOKEN } from './config';
import type { IssueRecord } from '../components/SupportLog/types';

// GET /api/requests/config/operational-issue-types
export interface IssueTypeItem {
  id: string;
  name: string;
  category: 'OPERATIONAL' | 'ERP';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IssueTypesResponse {
  success: boolean;
  count: number;
  counts: {
    operational: number;
    erp: number;
    total: number;
  };
  operationalIssueTypes: IssueTypeItem[];
  erpIssueTypes: IssueTypeItem[];
}

export async function fetchIssueTypes(token?: string): Promise<IssueTypesResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };

  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(
    `${API_BASE_URL}/api/requests/config/operational-issue-types`,
    { method: 'GET', headers }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to fetch issue types: ${response.statusText}`
    );
  }

  return response.json() as Promise<IssueTypesResponse>;
}

// POST /api/requests/issue
export type IssuePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IssueGroupType = 'OPERATIONAL' | 'ERP';

export interface SubmitIssueAttachment {
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
}

export interface SubmitIssueRequest {
  type?: 'ISSUE' | 'FEATURE';
  title: string;
  description: string;
  priority?: IssuePriority;
  issueType?: IssueGroupType;
  operationalIssueTypeId?: string;
  affectedWorkstationIds?: string[];
  otherIssueDescription?: string;
  useCaseImpact?: string;
  attachments?: SubmitIssueAttachment[];
}

export interface SubmitIssueReporter {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface SubmitIssueType {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubmitIssueResponseAttachment {
  id: string;
  requestId: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
}

export interface SubmitIssueResponseRequest {
  id: string;
  type: string;
  description: string;
  reporterId: string;
  reporter: SubmitIssueReporter;
  priority: IssuePriority;
  workstationId: string | null;
  workstation: Record<string, unknown> | null;
  issueTypeId: string | null;
  issueType: 'OPERATIONAL' | 'ERP' | 'OTHERS' | null;
  operationalIssueType?: { id: string; name: string } | null;
  issueStatus: string;
  title: string;
  resolverId: string | null;
  resolver: SubmitIssueReporter | null;
  resolutionSummary: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  featureStatus: string | null;
  useCaseImpact: string | null;
  adminTimeline: string | null;
  adminComment: string | null;
  affectedStations?: { workstation?: { name: string }; station?: { name: string } }[];
  assignedBy?: SubmitIssueReporter | null;
  attachments: SubmitIssueResponseAttachment[];
  createdAt: string;
  updatedAt: string;
  issueTypeGroup?: string;
}

export interface SubmitIssueResponse {
  success: boolean;
  request: SubmitIssueResponseRequest;
}

export async function submitIssue(
  body: SubmitIssueRequest,
  token?: string
): Promise<SubmitIssueResponse> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };

  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const type = body.type;
  const payload = {
    ...body,
    type,
  };

  const endpoint = type === 'FEATURE' ? 'feature' : 'issue';

  const response = await fetch(`${API_BASE_URL}/api/requests/${endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to submit request: ${response.statusText}`
    );
  }

  return response.json() as Promise<SubmitIssueResponse>;
}


export async function uploadFileToCdn(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);

  const response = await fetch('https://catalogue.createyourmeta-iv.com/upload/image', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Image upload failed: ${response.statusText}`
    );
  }

  const data = (await response.json()) as { success: boolean; url?: string; message?: string };
  if (!data.success || !data.url) {
    throw new Error(data.message || 'Image upload failed');
  }

  return data.url;
}

export async function filesToAttachments(files: File[]): Promise<SubmitIssueAttachment[]> {
  return Promise.all(
    files.map(async (file) => ({
      fileName: file.name,
      fileUrl: await uploadFileToCdn(file),
      fileType: file.type,
      fileSize: file.size,
    }))
  );
}

// GET /api/requests
export interface FetchRequestsParams {
  type?: 'ISSUE' | 'FEATURE';
  issueStatus?: string;
  featureStatus?: string;
  reporterId?: string;
  resolverId?: string;
  workstationId?: string;
  priority?: string;
  page?: number | string;
  limit?: number | string;
}

export interface FetchRequestsResponse {
  success: boolean;
  total: number;
  page: number;
  limit: number;
  count: number;
  requests: SubmitIssueResponseRequest[];
}

export async function fetchSupportRequests(
  params: FetchRequestsParams = {},
  token?: string
): Promise<{ requests: IssueRecord[]; total: number }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };

  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const queryParams = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      queryParams.append(key, String(val));
    }
  });

  const queryStr = queryParams.toString();
  const url = `${API_BASE_URL}/api/requests${queryStr ? `?${queryStr}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to fetch requests: ${response.statusText}`
    );
  }

  const data = (await response.json()) as FetchRequestsResponse;
  return {
    requests: data.requests.map(mapBackendRequestToIssueRecord),
    total: data.total || 0,
  };
}

export function mapBackendRequestToIssueRecord(req: SubmitIssueResponseRequest): IssueRecord {
  let priority: IssueRecord['priority'] = 'Low';
  if (req.priority) {
    const p = req.priority.toUpperCase();
    if (p === 'CRITICAL') priority = 'Critical';
    else if (p === 'HIGH') priority = 'High';
    else if (p === 'MEDIUM') priority = 'Medium';
    else if (p === 'LOW') priority = 'Low';
  }

  let status: IssueRecord['status'] = 'Submitted';
  if (req.type === 'FEATURE') {
    const featureStatusMap: Record<string, IssueRecord['status']> = {
      'UNDER_REVIEW': 'Under Review',
      'APPROVED': 'Approved',
      'REJECTED': 'Rejected',
      'PLANNED': 'Planned',
      'IMPLEMENTED': 'Implemented',
    };
    status = (req.featureStatus ? featureStatusMap[req.featureStatus.toUpperCase()] : undefined) ?? 'Submitted';
  } else {
    const issueStatusMap: Record<string, IssueRecord['status']> = {
      'SUBMITTED': 'Submitted',
      'ASSIGNED': 'Assigned',
      'IN_PROGRESS': 'In Progress',
      'REJECTED': 'Rejected',
      'CLOSED': 'Closed',
      'PENDING_CLOSURE': 'Pending Closure',
    };
    status = (req.issueStatus ? issueStatusMap[req.issueStatus.toUpperCase()] : undefined) ?? 'Submitted';
  }

  let type = '';
  if (req.type === 'ISSUE') {
    type = req.issueType === 'ERP' ? 'ERP Related' : 'Operational';
  } else {
    type = 'Feature Request';
  }

  let workstations = '';
  if (req.workstation) {
    workstations = `${req.workstation.name} (${req.workstation.location || ''})`;
  } else if (req.affectedStations && req.affectedStations.length > 0) {
    workstations = req.affectedStations
      .map(as => as.workstation?.name || as.station?.name)
      .filter(Boolean)
      .join(', ');
  }

  const useCaseImpact = req.useCaseImpact
    ? req.useCaseImpact
      .split('_')
      .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ')
    : '';

  const attachments = req.attachments
    ? req.attachments.map(att => ({
        id: att.id,
        fileName: att.fileName,
        fileUrl: att.fileUrl,
        fileType: att.fileType,
        fileSize: att.fileSize,
      }))
    : [];

  return {
    id: req.id,
    title: req.title || req.description?.slice(0, 30) || 'Untitled',
    description: req.description || '',
    type,
    category: req.operationalIssueType?.name || 'N/A',
    useCaseImpact,
    raisedBy: req.reporter ? `${req.reporter.firstName} ${req.reporter.lastName}` : 'Unknown',
    adminName: req.resolver ? `${req.resolver.firstName} ${req.resolver.lastName}` : 'N/A',
    resolverName: req.resolver ? `${req.resolver.firstName} ${req.resolver.lastName}` : 'N/A',
    assignedByName: req.assignedBy ? `${req.assignedBy.firstName} ${req.assignedBy.lastName}` : 'N/A',
    status,
    priority,
    workstations,
    attachments,
    createdAt: req.createdAt,
  };
}

// PATCH /api/requests/{id}/assign
export interface AssignResolverRequest {
  resolverId: string;
  comment?: string;
  attachments?: SubmitIssueAttachment[];
}

export async function assignResolverToIssue(
  id: string,
  body: AssignResolverRequest,
  token?: string
): Promise<{ success: boolean; request: SubmitIssueResponseRequest }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/requests/${id}/assign`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to assign resolver: ${response.statusText}`
    );
  }

  return response.json() as Promise<{ success: boolean; request: SubmitIssueResponseRequest }>;
}

// PATCH /api/requests/{id}/reject
export interface RejectIssueRequest {
  comment: string;
  attachments?: SubmitIssueAttachment[];
}

export async function rejectIssue(
  id: string,
  body: RejectIssueRequest,
  token?: string
): Promise<{ success: boolean; request: SubmitIssueResponseRequest }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/requests/${id}/reject`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to reject issue: ${response.statusText}`
    );
  }

  return response.json() as Promise<{ success: boolean; request: SubmitIssueResponseRequest }>;
}

// PATCH /api/requests/{id}/resolve
export interface ResolveIssueRequest {
  summary: string;
  notes?: string;
  attachments?: SubmitIssueAttachment[];
}

export async function resolveIssue(
  id: string,
  body: ResolveIssueRequest,
  token?: string
): Promise<{ success: boolean; request: SubmitIssueResponseRequest }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/requests/${id}/resolve`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to resolve issue: ${response.statusText}`
    );
  }

  return response.json() as Promise<{ success: boolean; request: SubmitIssueResponseRequest }>;
}

// PATCH /api/requests/{id}/acknowledge
export interface AcknowledgeIssueRequest {
  actionSteps: string;
}

export async function acknowledgeIssue(
  id: string,
  body: AcknowledgeIssueRequest,
  token?: string
): Promise<{ success: boolean; request: SubmitIssueResponseRequest }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/requests/${id}/acknowledge`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to acknowledge issue: ${response.statusText}`
    );
  }

  return response.json() as Promise<{ success: boolean; request: SubmitIssueResponseRequest }>;
}

// PATCH /api/requests/{id}/decline-assignment
export interface DeclineAssignmentRequest {
  reason: string;
}

export async function declineAssignment(
  id: string,
  body: DeclineAssignmentRequest,
  token?: string
): Promise<{ success: boolean; request: SubmitIssueResponseRequest }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/requests/${id}/decline-assignment`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to decline assignment: ${response.statusText}`
    );
  }

  return response.json() as Promise<{ success: boolean; request: SubmitIssueResponseRequest }>;
}

// PATCH /api/requests/{id}/review
export interface ReviewFeatureRequest {
  attachments?: SubmitIssueAttachment[];
}

export async function markFeatureUnderReview(
  id: string,
  body: ReviewFeatureRequest,
  token?: string
): Promise<{ success: boolean; request: SubmitIssueResponseRequest }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/requests/${id}/review`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to mark feature under review: ${response.statusText}`
    );
  }

  return response.json() as Promise<{ success: boolean; request: SubmitIssueResponseRequest }>;
}

// PATCH /api/requests/{id}/decide
export interface DecideFeatureRequest {
  decision: string;
  comment: string;
  timeline?: string;
  attachments?: SubmitIssueAttachment[];
}

export async function decideFeature(
  id: string,
  body: DecideFeatureRequest,
  token?: string
): Promise<{ success: boolean; request: SubmitIssueResponseRequest }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/requests/${id}/decide`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to record feature decision: ${response.statusText}`
    );
  }

  return response.json() as Promise<{ success: boolean; request: SubmitIssueResponseRequest }>;
}

// PATCH /api/requests/{id}/reopen
export async function reopenIssue(
  id: string,
  token?: string
): Promise<{ success: boolean; request: SubmitIssueResponseRequest }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/requests/${id}/reopen`, {
    method: 'PATCH',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to reopen issue: ${response.statusText}`
    );
  }

  return response.json() as Promise<{ success: boolean; request: SubmitIssueResponseRequest }>;
}

// PATCH /api/requests/{id}/closure
export interface DecideClosureRequest {
  decision: 'APPROVE' | 'REJECT';
  comment?: string;
}

export async function decideClosure(
  id: string,
  body: DecideClosureRequest,
  token?: string
): Promise<{ success: boolean; request: SubmitIssueResponseRequest }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/requests/${id}/closure`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to record closure decision: ${response.statusText}`
    );
  }

  return response.json() as Promise<{ success: boolean; request: SubmitIssueResponseRequest }>;
}

// GET /api/requests/{id}/activity
export interface ActivityActor {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface RequestActivityItem {
  id: string;
  requestId: string;
  actorId: string;
  type: string;
  message: string;
  metadata: {
    resolverId?: string;
    newStatus?: string;
    summary?: string;
    comment?: string;
    decision?: string;
  } | null;
  createdAt: string;
  actor: ActivityActor;
}

export interface MappedActivityItem {
  type: string;
  user: string;
  by: string;
  action: string;
  value: string;
  comment: string;
  time: string;
  date?: string;
}

export function mapBackendActivitiesToView(activities: RequestActivityItem[]): MappedActivityItem[] {
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }).toLowerCase();
  };

  const formatDateLabel = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const itemDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffTime = today.getTime() - itemDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return activities.map((act, index, arr) => {
    const type = act.type;
    const actorName = `${act.actor?.firstName || ''} ${act.actor?.lastName || ''}`.trim() || "Unknown";
    
    let viewType = "status";
    let action = act.message;
    let value = "";
    let user = actorName;
    let by = "";
    let comment = "";
    
    if (type === "CREATED") {
      viewType = "raised";
      action = "raised an issue.";
    } else if (type === "ASSIGNED" || type === "REASSIGNED") {
      viewType = "assigned";
      by = actorName;
      const match = act.message.match(/to (.*?) —/);
      user = match ? match[1] : (act.metadata?.resolverId || "someone");
      action = "Issue assigned to";
    } else if (type === "STATUS_CHANGED") {
      viewType = "status";
      action = "Status updated to";
      value = act.metadata?.newStatus || "Unknown";
    } else if (type === "ACKNOWLEDGED") {
      viewType = "status";
      action = "Status updated to";
      value = "In Progress";
    } else if (type === "RESOLVED") {
      viewType = "comment";
      action = "resolved the issue";
      comment = act.metadata?.summary || "";
    } else if (type === "CLOSURE_DECISION") {
      if (act.metadata?.comment) {
        viewType = "comment";
        action = `decided closure: ${act.metadata.decision}`;
        comment = act.metadata.comment;
      } else {
        viewType = "status";
        action = "Closure decision:";
        value = act.metadata?.decision || "";
      }
    } else if (type === "REJECTED") {
      viewType = "comment";
      action = "rejected the issue";
      comment = act.metadata?.comment || "";
    } else if (type === "DECISION_MADE") {
      if (act.metadata?.comment) {
        viewType = "comment";
        action = `decided feature: ${act.metadata.decision}`;
        comment = act.metadata.comment;
      } else {
        viewType = "status";
        action = "Decision made:";
        value = act.metadata?.decision || "";
      }
    }

    const currentDateLabel = formatDateLabel(act.createdAt);
    let showDate = false;
    if (index === 0) {
      showDate = true;
    } else {
      const prevDateLabel = formatDateLabel(arr[index - 1].createdAt);
      if (currentDateLabel !== prevDateLabel) {
        showDate = true;
      }
    }

    return {
      type: viewType,
      user,
      by,
      action,
      value,
      comment,
      time: formatTime(act.createdAt),
      date: showDate ? currentDateLabel : undefined,
    };
  });
}

export async function fetchRequestActivity(
  requestId: string,
  token?: string
): Promise<{ activities: MappedActivityItem[]; count: number }> {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  const authToken = token || API_TOKEN;
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const response = await fetch(`${API_BASE_URL}/api/requests/${requestId}/activity`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as { message?: string }).message ||
      `Failed to fetch request activity: ${response.statusText}`
    );
  }

  const data = await response.json();
  return {
    activities: mapBackendActivitiesToView(data.activities || []),
    count: data.count || 0,
  };
}