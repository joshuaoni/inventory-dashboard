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
  issueType: SubmitIssueType | null;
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
  attachments: SubmitIssueResponseAttachment[];
  createdAt: string;
  updatedAt: string;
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
  requests: any[];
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

export function mapBackendRequestToIssueRecord(req: any): IssueRecord {
  let priority: any = 'Low';
  if (req.priority) {
    const p = req.priority.toUpperCase();
    if (p === 'CRITICAL') priority = 'Critical';
    else if (p === 'HIGH') priority = 'High';
    else if (p === 'MEDIUM') priority = 'Medium';
    else if (p === 'LOW') priority = 'Low';
  }

  let status: any = 'Submitted';
  if (req.type === 'FEATURE') {
    if (req.featureStatus === 'UNDER_REVIEW') status = 'Under Review';
    else if (req.featureStatus) {
      status = req.featureStatus.charAt(0) + req.featureStatus.slice(1).toLowerCase();
    }
  } else {
    if (req.issueStatus === 'IN_PROGRESS') status = 'Assigned';
    else if (req.issueStatus) {
      status = req.issueStatus.charAt(0) + req.issueStatus.slice(1).toLowerCase();
    }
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
      .map((as: any) => as.workstation?.name || as.station?.name)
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
    ? req.attachments.map((att: any) => ({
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
): Promise<{ success: boolean; request: any }> {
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

  return response.json() as Promise<{ success: boolean; request: any }>;
}