import { API_BASE_URL, API_TOKEN } from './config';

export interface ActivityLogUser {
  _id: string;
  id?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface ActivityLog {
  _id?: string;
  id?: string;
  user?: ActivityLogUser | string;
  action: string;
  resource: string;
  resourceId?: string;
  method: string;
  path: string;
  ip?: string;
  userAgent?: string;
  message?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt?: string;
}

export interface ActivityLogsResponse {
  success: boolean;
  logs: ActivityLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ActivityLogsQuery {
  action?: string;
  resource?: string;
  userId?: string;
  method?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface FriendlyLogParts {
  before: string;
  entity?: string;
  after?: string;
}

export interface ActivityTextSegment {
  text: string;
  bold?: boolean;
}

export interface ActivityTextParts {
  actor?: string;
  text: string;
  segments: ActivityTextSegment[];
}

/**
 * Converts a raw activity log entry into structured human-readable parts.
 * `entity` is the key noun (workstation/project name) that should be rendered bold.
 * Pass `entityNames` (id→name) to resolve IDs found in metadata or path.
 */
export function friendlyLogParts(
  log: ActivityLog,
  entityNames?: Record<string, string>,
): FriendlyLogParts {
  const name = formatLogUserName(log);
  const rawPath = log.path ?? '';
  const path = rawPath.toLowerCase();
  const method = (log.method ?? '').toUpperCase();
  const action = (log.action ?? '').toLowerCase();
  const resource = (log.resource ?? '').toLowerCase();
  const meta = log.metadata ?? {};
  const lookup = entityNames ?? {};

  const resolve = (id: unknown): string | undefined => {
    if (!id || typeof id !== 'string') return undefined;
    return lookup[id] ?? undefined;
  };

  const metaStr = (key: string): string | undefined => {
    const v = meta[key];
    return typeof v === 'string' ? v : undefined;
  };

  const extractNameFromMessage = (prefix: string): string | undefined => {
    if (!log.message) return undefined;
    const match = log.message.match(new RegExp(`${prefix}:\\s*(.+)`, 'i'));
    return match?.[1]?.trim() ?? undefined;
  };

  // ── Auth ──
  if (path.includes('/auth/login') || action === 'login' || (resource === 'auth' && method === 'POST' && path.includes('login'))) {
    return { before: `${name} logged in` };
  }
  if (path.includes('/auth/logout') || action === 'logout') {
    return { before: `${name} logged out` };
  }
  if (path.includes('/auth/register') || action === 'register') {
    return { before: `${name} registered a new account` };
  }
  if (path.includes('/auth/reset-password') || path.includes('/auth/forgot-password') || log.message === 'Password changed') {
    return { before: `${name} reset their password` };
  }
  if (path.includes('/auth/me') && method === 'GET') {
    return { before: `${name} viewed their profile` };
  }

  // ── Projects ──
  if (resource === 'project' || resource === 'projects' || path.includes('/api/projects')) {
    // Resolve project name from metadata, resourceId lookup, or path segment
    const projectId = log.resourceId ?? extractSegmentAfter(rawPath, '/projects/');
    const projectName =
      metaStr('projectName') ??
      metaStr('name') ??
      metaStr('title') ??
      resolve(projectId);

    if (path.includes('/start-at-station') || action === 'start_project') {
      const stationName = resolve(metaStr('stationId')) ?? metaStr('stationName');
      if (projectName && stationName) return { before: `${name} started`, entity: projectName, after: ` at ${stationName}` };
      if (projectName) return { before: `${name} started project`, entity: projectName };
      if (stationName) return { before: `${name} started a project at`, entity: stationName };
      return { before: `${name} started a project at a workstation` };
    }

    if (path.includes('/pause')) {
      if (log.message?.toLowerCase().includes('pause requested')) {
        const stationName = resolve(metaStr('stationId')) ?? metaStr('stationName');
        if (projectName && stationName) return { before: `${name} requested to pause`, entity: projectName, after: ` at ${stationName}` };
        if (projectName) return { before: `${name} requested to pause project`, entity: projectName };
        if (stationName) return { before: `${name} requested to pause a project at`, entity: stationName };
        return { before: `${name} requested to pause a project` };
      }
      if (projectName) return { before: `${name} paused project`, entity: projectName };
      return { before: `${name} paused a project` };
    }

    if (log.message?.toLowerCase().includes('pause approved')) {
      if (projectName) return { before: `${name} approved a pause for project`, entity: projectName };
      return { before: `${name} approved a project pause request` };
    }
    if (log.message?.toLowerCase().includes('pause rejected')) {
      if (projectName) return { before: `${name} rejected a pause for project`, entity: projectName };
      return { before: `${name} rejected a project pause request` };
    }

    if (path.includes('/resume') || action === 'resume_project') {
      if (projectName) return { before: `${name} resumed project`, entity: projectName };
      return { before: `${name} resumed a project` };
    }

    if (path.includes('/archive') || action === 'archive_project') {
      if (projectName) return { before: `${name} archived project`, entity: projectName };
      return { before: `${name} archived a project` };
    }

    if (path.includes('/deliver') || log.message?.toLowerCase().includes('delivered')) {
      if (projectName) return { before: `${name} marked project`, entity: projectName, after: ' as delivered' };
      return { before: `${name} marked a project as delivered` };
    }

    if (path.includes('/mark-production-ready') || path.includes('/production-ready') || log.message?.toLowerCase().includes('production ready')) {
      if (projectName) return { before: `${name} marked project`, entity: projectName, after: ' as production ready' };
      return { before: `${name} marked a project as production ready` };
    }

    if (path.includes('/mark-design-complete') || log.message?.toLowerCase().includes('design complete') || log.message?.toLowerCase().includes('design done')) {
      if (projectName) return { before: `${name} marked design complete for`, entity: projectName };
      return { before: `${name} marked design as complete` };
    }

    if (path.includes('/add-production-stations') || path.includes('/production-stations')) {
      if (projectName) return { before: `${name} moved project`, entity: projectName, after: ' to production' };
      return { before: `${name} moved a project to production` };
    }

    if (path.includes('/quantities')) {
      if (projectName) return { before: `${name} updated quantities for`, entity: projectName };
      return { before: `${name} updated project quantities` };
    }

    if (path.includes('/station/')) {
      const stationId = extractSegmentAfter(rawPath, '/station/');
      const stationName = resolve(stationId);
      if (stationName) return { before: `${name} viewed projects at`, entity: stationName };
      return { before: `${name} viewed workstation projects` };
    }
    if (path.includes('/activity')) return { before: `${name} viewed station activity` };

    if (method === 'POST') {
      const projName = projectName ?? extractNameFromMessage('Project created');
      if (projName) return { before: `${name} created project`, entity: projName };
      return { before: `${name} created a new project` };
    }
    if (method === 'PUT' || method === 'PATCH') {
      const projName = projectName ?? extractNameFromMessage('Project updated');
      if (projName) return { before: `${name} updated project`, entity: projName };
      return { before: `${name} updated a project` };
    }
    if (method === 'DELETE') {
      const projName = projectName ?? extractNameFromMessage('Project deleted');
      if (projName) return { before: `${name} deleted project`, entity: projName };
      return { before: `${name} deleted a project` };
    }
    if (method === 'GET') return { before: `${name} viewed projects` };
  }

  // ── Transfers ──
  if (resource === 'transfer' || resource === 'transfers' || path.includes('/api/transfers')) {
    const transferName =
      metaStr('transferName') ??
      metaStr('name') ??
      metaStr('orderNumber') ??
      metaStr('reference') ??
      resolve(log.resourceId);

    if (path.includes('/receive') || action === 'receive') {
      if (transferName) return { before: `${name} received transfer`, entity: transferName };
      return { before: `${name} received a transfer` };
    }
    if (log.message === 'Transfer order rejected' || log.message === 'Transfer order declined') {
      if (transferName) return { before: `${name} rejected transfer`, entity: transferName };
      return { before: `${name} rejected a transfer` };
    }
    if (log.message === 'Transfer order approved') {
      if (transferName) return { before: `${name} approved transfer`, entity: transferName };
      return { before: `${name} approved a transfer` };
    }
    if (log.message === 'Transfer order completed') {
      if (transferName) return { before: `${name} completed transfer`, entity: transferName };
      return { before: `${name} completed a transfer` };
    }
    if (log.message === 'Transfer order paused') {
      if (transferName) return { before: `${name} paused transfer`, entity: transferName };
      return { before: `${name} paused a transfer` };
    }
    if (log.message === 'Transfer order resumed') {
      if (transferName) return { before: `${name} resumed transfer`, entity: transferName };
      return { before: `${name} resumed a transfer` };
    }
    if (method === 'POST') {
      if (transferName) return { before: `${name} created transfer`, entity: transferName };
      return { before: `${name} created a transfer order` };
    }
    if (method === 'DELETE') {
      if (transferName) return { before: `${name} deleted transfer`, entity: transferName };
      return { before: `${name} deleted a transfer` };
    }
    if (method === 'GET') return { before: `${name} viewed transfers` };
  }

  // ── Stations / Workstations ──
  if (resource === 'station' || resource === 'stations' || path.includes('/api/stations')) {
    const stationName =
      metaStr('stationName') ??
      resolve(extractSegmentAfter(rawPath, '/stations/')) ??
      extractNameFromMessage('station');

    if (path.includes('/assign-staff') || (action === 'assign' && log.message?.includes('Staff assigned'))) {
      const staffName = metaStr('staffName');
      if (stationName && staffName) return { before: `${name} assigned ${staffName} to`, entity: stationName };
      if (stationName) return { before: `${name} assigned staff to`, entity: stationName };
      return { before: `${name} assigned staff to a workstation` };
    }
    if (path.includes('/unassign-staff') || (action === 'unassign' && log.message?.includes('Staff unassigned'))) {
      const staffName = metaStr('staffName');
      if (stationName && staffName) return { before: `${name} removed ${staffName} from`, entity: stationName };
      if (stationName) return { before: `${name} removed staff from`, entity: stationName };
      return { before: `${name} removed staff from a workstation` };
    }
    if (path.includes('/assign-team-lead') || log.message?.includes('Team lead assigned')) {
      if (stationName) return { before: `${name} assigned a team lead to`, entity: stationName };
      return { before: `${name} assigned a team lead` };
    }
    if (log.message?.includes('Team lead unassigned')) {
      if (stationName) return { before: `${name} removed a team lead from`, entity: stationName };
      return { before: `${name} removed a team lead` };
    }
    if (method === 'POST') {
      const wsName = metaStr('name') ?? extractNameFromMessage('Station created');
      if (wsName) return { before: `${name} created workstation`, entity: wsName };
      return { before: `${name} created a workstation` };
    }
    if (method === 'PUT' || method === 'PATCH') {
      const wsName = metaStr('name') ?? extractNameFromMessage('Station updated');
      if (wsName) return { before: `${name} updated workstation`, entity: wsName };
      return { before: `${name} updated a workstation` };
    }
    if (method === 'DELETE') {
      const wsName = metaStr('name') ?? extractNameFromMessage('Station deleted');
      if (wsName) return { before: `${name} deleted workstation`, entity: wsName };
      return { before: `${name} deleted a workstation` };
    }
    if (method === 'GET') return { before: `${name} viewed workstations` };
  }

  // ── Users ──
  if (resource === 'user' || resource === 'users' || path.includes('/api/users')) {
    if (path.includes('/role') || log.message === 'User role changed') {
      const email = metaStr('targetEmail');
      const newRole = metaStr('newRole');
      if (email && newRole) return { before: `${name} changed ${email}'s role to`, entity: newRole };
      return { before: `${name} updated a user's role` };
    }
    if (log.message === 'Account disabled') {
      const email = metaStr('email');
      if (email) return { before: `${name} disabled account for`, entity: email };
      return { before: `${name} disabled a user account` };
    }
    if (method === 'DELETE') return { before: `${name} deleted a user account` };
    if (method === 'GET') return { before: `${name} viewed the team` };
  }

  if (path.includes('/api/logs')) return { before: `${name} viewed activity logs` };
  if (path.includes('/api/categories')) return { before: `${name} viewed categories` };

  // ── Fallback ──
  const verbMap: Record<string, string> = { GET: 'viewed', POST: 'created', PUT: 'updated', PATCH: 'updated', DELETE: 'deleted' };
  const verb = verbMap[method] ?? action ?? 'performed an action on';
  const target = resource || 'a resource';
  return { before: `${name} ${verb} ${target}` };
}

/** Flat string version for simple contexts. */
export function friendlyLogDescription(
  log: ActivityLog,
  entityNames?: Record<string, string>,
): string {
  const parts = friendlyLogParts(log, entityNames);
  if (parts.entity) return `${parts.before} ${parts.entity}${parts.after ?? ''}`;
  return `${parts.before}${parts.after ?? ''}`;
}

/**
 * Text for the activity logs table: prefer backend `message` (already includes full context).
 * Otherwise derive from `friendlyLogParts` but strip the leading user name — the User column
 * already shows who performed the action.
 */
export function activityTableActivityText(
  log: ActivityLog,
  entityNames?: Record<string, string>,
): string {
  return activityTableActivityParts(log, entityNames).text;
}

export function activityTableActivityParts(
  log: ActivityLog,
  entityNames?: Record<string, string>,
): ActivityTextParts {
  const raw = log.message?.trim();
  const actor = formatLogUserName(log);
  if (raw) {
    const cleaned = removeEmailFromActivityMessage(raw);
    const actorPrefix = `${actor} `;
    const startsWithActor = cleaned.startsWith(actorPrefix);
    const actorInMessage = containsActorName(cleaned, actor);
    const text = cleaned.startsWith(actorPrefix)
      ? cleaned.slice(actorPrefix.length).trimStart()
      : cleaned;
    return {
      actor: startsWithActor || !actorInMessage ? actor : undefined,
      text,
      segments: highlightActivitySegments(
        text,
        startsWithActor || !actorInMessage ? undefined : actor,
      ),
    };
  }

  const parts = friendlyLogParts(log, entityNames);
  let before = parts.before;
  const prefix = `${actor} `;
  if (before.startsWith(prefix)) before = before.slice(prefix.length);
  const chunks: string[] = [before.trim()];
  if (parts.entity?.trim()) chunks.push(parts.entity.trim());
  if (parts.after?.trim()) chunks.push(parts.after.trim());
  const text = chunks.filter(Boolean).join(' ');
  return {
    actor,
    text,
    segments: highlightActivitySegments(text),
  };
}

function removeEmailFromActivityMessage(message: string): string {
  return message
    .replace(/\s*\([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function containsActorName(message: string, actorName: string): boolean {
  if (!actorName.trim()) return false;
  return new RegExp(`\\b${escapeRegExp(actorName.trim())}\\b`).test(message);
}

function highlightActivitySegments(
  text: string,
  actorName?: string,
): ActivityTextSegment[] {
  const segments: ActivityTextSegment[] = [];
  const patterns = ['Project\\s+"[^"]+"\\s+\\(PRJ-[^)]+\\)'];
  if (actorName?.trim()) {
    patterns.push(escapeRegExp(actorName.trim()));
  }
  const regex = new RegExp(patterns.join('|'), 'g');
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start) });
    }
    segments.push({ text: match[0], bold: true });
    lastIndex = end;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) });
  }

  return segments.length ? segments : [{ text }];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractSegmentAfter(path: string, marker: string): string | undefined {
  const idx = path.toLowerCase().indexOf(marker.toLowerCase());
  if (idx === -1) return undefined;
  const rest = path.slice(idx + marker.length);
  const seg = rest.split('/')[0];
  return seg || undefined;
}

export function formatLogUserName(log: ActivityLog): string {
  const u = log.user;
  if (!u) return 'System';
  if (typeof u === 'string') return u;
  const parts = [u.firstName, u.lastName].filter(Boolean);
  return parts.length ? parts.join(' ') : u.email ?? 'Someone';
}

export async function fetchActivityLogs(
  params: ActivityLogsQuery = {},
  token?: string
): Promise<ActivityLogsResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    query.set(key, String(value));
  }

  const url = `${API_BASE_URL}/api/logs${
    query.toString() ? `?${query.toString()}` : ''
  }`;

  const response = await fetch(url, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      (errorData as any).message ||
        `Failed to fetch activity logs: ${response.statusText}`
    );
  }

  const payload = (await response.json()) as ActivityLogsResponse;
  return normalizeActivityLogsResponse(payload);
}

function normalizeActivityLogsResponse(
  payload: ActivityLogsResponse,
): ActivityLogsResponse {
  return {
    ...payload,
    logs: (payload.logs ?? []).map((log) => normalizeActivityLog(log)),
  };
}

function normalizeActivityLog(log: ActivityLog): ActivityLog {
  const userObj = asActivityLogUser(log.user);
  const normalizedUser =
    userObj
      ? {
          ...userObj,
          _id: userObj._id ?? userObj.id,
          id: userObj.id ?? userObj._id,
        }
      : log.user;

  return {
    ...log,
    _id: log._id ?? log.id,
    id: log.id ?? log._id,
    user: normalizedUser,
  };
}

function asActivityLogUser(value: ActivityLog["user"]): ActivityLogUser | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as ActivityLogUser;
}

