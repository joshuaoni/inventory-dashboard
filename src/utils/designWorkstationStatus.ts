import type { ProjectApiResponse } from '../api/projects';
import type { Project } from '../store/projectStore';

/**
 * Matches Prisma `StationDesignStatus` on `project_stations.design_status`
 * (meta-erp-pgdb `prisma/schema.prisma`).
 */
export const STATION_DESIGN_STATUS = [
  'NOT_SUBMITTED',
  'INCOMING',
  'IN_PROGRESS',
  'IN_REVIEW',
  'ACCEPTED',
  'REJECTED',
] as const;

export type StationDesignStatus = (typeof STATION_DESIGN_STATUS)[number];

/** Canonical display order for known design statuses. */
export const DESIGN_STATUS_ORDER = [
  'INCOMING',
  'NOT_SUBMITTED',
  'IN_PROGRESS',
  'IN_REVIEW',
  'ACCEPTED',
  'REJECTED',
] as const;

/** Fixed tab list for design workstation views — always shown in this order. */
export const DESIGN_WORKSTATION_TABS = [
  'All',
  'Not Started Designs',
  'Incoming Designs',
  'In Progress Designs',
  'In Review Designs',
  'Approved Designs',
  'Rejected Designs',
  'Paused Designs',
] as const;

/** Maps raw designStatus values to their design workstation tab label. */
export const DESIGN_STATUS_TAB_LABEL: Record<string, string> = {
  NOT_SUBMITTED: 'Not Started Designs',
  INCOMING:      'Incoming Designs',
  IN_PROGRESS:   'In Progress Designs',
  IN_REVIEW:     'In Review Designs',
  ACCEPTED:      'Approved Designs',
  REJECTED:      'Rejected Designs',
};

const DESIGN_STATUS_DISPLAY: Record<string, string> = {
  NOT_SUBMITTED: 'Not Started',
  ACCEPTED: 'Approved',
};

/** Converts a raw designStatus value to its display label. */
export function formatDesignStatusLabel(raw: string): string {
  if (raw in DESIGN_STATUS_DISPLAY) return DESIGN_STATUS_DISPLAY[raw];
  return raw
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

/** Returns the raw `designStatus` string from the project's workstation record, or an empty string if not set. */
export function getDesignStatusAtStation(project: Project, workstationId: string): string {
  const ws = project.workstations?.find((w) => String(w.id) === String(workstationId));
  return (ws?.designStatus ?? '').toUpperCase();
}

/** Merge `/api/projects/station/:id/dashboard` project buckets; dedupe by project id (first occurrence wins). */
export function mergeStationDashboardProjectRows(projects: {
  incoming?: unknown[];
  inProgress?: unknown[];
  paused?: unknown[];
  transferred?: unknown[];
  completed?: unknown[];
  rejected?: unknown[];
}): ProjectApiResponse[] {
  const buckets = [
    projects.incoming,
    projects.inProgress,
    projects.paused,
    projects.transferred,
    projects.completed,
    projects.rejected,
  ];
  const ids = new Set<string>();
  const out: ProjectApiResponse[] = [];
  for (const bucket of buckets) {
    if (!bucket) continue;
    for (const raw of bucket) {
      const id = String((raw as { _id?: string; id?: string })._id ?? (raw as { id?: string }).id ?? '');
      if (!id || ids.has(id)) continue;
      ids.add(id);
      out.push(raw as ProjectApiResponse);
    }
  }
  return out;
}
