import type { Project } from '../store/projectStore';
import type { ProjectDisplayStatus } from './projectStatus';

/** Status options available in the projects table filter (matches `Project.status` display values). */
export const PROJECT_TABLE_FILTER_STATUS_OPTIONS: {
  label: string;
  value: ProjectDisplayStatus;
}[] = [
  { label: 'Not Started', value: 'Not Started' },
  { label: 'In Progress', value: 'In Progress' },
  { label: 'Design Done', value: 'Design Done' },
  { label: 'Design Completed', value: 'Design Completed' },
  { label: 'Production Ready', value: 'Production Ready' },
  { label: 'Production done', value: 'Production done' },
  { label: 'Completed', value: 'Completed' },
  { label: 'Delivered', value: 'Delivered' },
];

export type ProjectPhaseFilterValue =
  | 'all'
  | 'design'
  | 'production_ready'
  | 'production';

export interface ProjectTableFiltersState {
  /** Inclusive lower bound on project start (YYYY-MM-DD from date input). */
  startDateFrom: string;
  /** Inclusive upper bound on project deadline / end date (YYYY-MM-DD). */
  endDateTo: string;
  /** Empty = any status. */
  statusValues: ProjectDisplayStatus[];
  phase: ProjectPhaseFilterValue;
  /** Empty string = any workstation. */
  workstationId: string;
}

export function defaultProjectTableFilters(): ProjectTableFiltersState {
  return {
    startDateFrom: '',
    endDateTo: '',
    statusValues: [],
    phase: 'all',
    workstationId: '',
  };
}

export function isFulfillmentStationName(name: string | undefined): boolean {
  return name?.trim().toLowerCase() === 'fulfillment';
}

/** Same phase classification as the Design / Production ready / Production tabs. */
export function getProjectPhase(
  p: Project,
  designStationIds: Set<string>
): Exclude<ProjectPhaseFilterValue, 'all'> {
  const isDesignOnly =
    p.workstations.length === 0 ||
    p.workstations.every(
      (ws) => designStationIds.has(ws.id) || isFulfillmentStationName(ws.name)
    );
  if (isDesignOnly) {
    return p.productionRequired ? 'production_ready' : 'design';
  }
  return 'production';
}

function localDateKeyFromIso(iso: string | undefined | null): string | null {
  if (iso == null || !String(iso).trim()) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function projectStartDateKey(p: Project): string | null {
  const raw = p.rawStartDate ?? p.rawCreatedAt ?? p.dateStarted;
  return localDateKeyFromIso(raw);
}

function projectDeadlineDateKey(p: Project): string | null {
  return localDateKeyFromIso(p.rawDeadline);
}

export function applyProjectTableFilters(
  projects: Project[],
  filters: ProjectTableFiltersState,
  designStationIds: Set<string>
): Project[] {
  return projects.filter((p) => {
    if (filters.phase !== 'all') {
      if (getProjectPhase(p, designStationIds) !== filters.phase) return false;
    }

    if (filters.statusValues.length > 0) {
      if (!filters.statusValues.includes(p.status)) return false;
    }

    if (filters.startDateFrom) {
      const startKey = projectStartDateKey(p);
      if (!startKey || startKey < filters.startDateFrom) return false;
    }

    if (filters.endDateTo) {
      const endKey = projectDeadlineDateKey(p);
      if (!endKey || endKey > filters.endDateTo) return false;
    }

    if (filters.workstationId) {
      if (!p.workstations.some((ws) => ws.id === filters.workstationId)) return false;
    }

    return true;
  });
}

export function projectTableFiltersAreActive(
  f: ProjectTableFiltersState
): boolean {
  return (
    Boolean(f.startDateFrom) ||
    Boolean(f.endDateTo) ||
    f.statusValues.length > 0 ||
    f.phase !== 'all' ||
    Boolean(f.workstationId)
  );
}
