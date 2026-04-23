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

/** UI tab labels aligned with {@link STATION_DESIGN_STATUS}. No separate tab for NOT_SUBMITTED — it is grouped under Incoming. */
export const DESIGN_STATUS_TAB_LABEL: Record<StationDesignStatus, string> = {
  NOT_SUBMITTED: 'Not submitted',
  INCOMING: 'Incoming',
  IN_PROGRESS: 'In progress',
  IN_REVIEW: 'In review',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
};

/** Statuses shown as own tabs (excludes NOT_SUBMITTED — merged into Incoming). */
export const DESIGN_WORKSTATION_TAB_STATUSES = STATION_DESIGN_STATUS.filter(
  (s): s is Exclude<StationDesignStatus, 'NOT_SUBMITTED'> => s !== 'NOT_SUBMITTED'
);

export const DESIGN_WORKSTATION_TABS = [
  'All',
  ...DESIGN_WORKSTATION_TAB_STATUSES.map((s) => DESIGN_STATUS_TAB_LABEL[s]),
] as const;

export type DesignWorkstationTab = (typeof DESIGN_WORKSTATION_TABS)[number];

const LABEL_TO_STATUS = Object.fromEntries(
  DESIGN_WORKSTATION_TAB_STATUSES.map((s) => [DESIGN_STATUS_TAB_LABEL[s], s])
) as Record<string, StationDesignStatus>;

export function tabLabelToDesignStatus(label: string): StationDesignStatus | undefined {
  return LABEL_TO_STATUS[label];
}

export function designTabLabelForStatus(status: StationDesignStatus): string {
  return DESIGN_STATUS_TAB_LABEL[status];
}

/** Bucket / tab counts: NOT_SUBMITTED rolls into Incoming (no separate Not submitted tab). */
export function designWorkstationBucketLabel(status: StationDesignStatus): string {
  if (status === 'NOT_SUBMITTED') return DESIGN_STATUS_TAB_LABEL.INCOMING;
  return DESIGN_STATUS_TAB_LABEL[status];
}

export function isIncomingDesignStatus(status: StationDesignStatus): boolean {
  return status === 'NOT_SUBMITTED' || status === 'INCOMING';
}

export function getDesignStatusAtStation(
  project: Project,
  workstationId: string
): StationDesignStatus {
  const ws = project.workstations?.find((w) => String(w.id) === String(workstationId));
  const raw = ws?.designStatus;
  if (
    typeof raw === 'string' &&
    (STATION_DESIGN_STATUS as readonly string[]).includes(raw)
  ) {
    return raw as StationDesignStatus;
  }
  return 'NOT_SUBMITTED';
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
