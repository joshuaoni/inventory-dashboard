import { useMemo, useCallback } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { mapApiProjectToProject, type Project } from '../../../store/projectStore';
import type { ProjectApiResponse } from '../../../api/projects';
import { isTransferAwaitingApproval } from '../../../api/transfers';
import type { StationDesignStatusProject } from '../../../api/workstations';
import { searchProjects } from '../../ProjectScreen/utils';
import {
  getDesignStatusAtStation,
  formatDesignStatusLabel,
  DESIGN_WORKSTATION_TABS,
  DESIGN_STATUS_TAB_LABEL,
} from '../../../utils/designWorkstationStatus';
import { dashboardTransferToApiTransfer } from '../helpers';
import type { WorkstationDataState } from './useWorkstationData';

/**
 * Converts the flat shape from GET /api/projects/station/:id/design-status
 * into a ProjectApiResponse-compatible object so mapApiProjectToProject works correctly.
 */
function normalizeDesignStatusProject(raw: StationDesignStatusProject, stationId: string): ProjectApiResponse {
  return {
    _id: raw.id,
    projectName: raw.projectName ?? '',
    projectCode: raw.projectCode ?? undefined,
    status: raw.projectStatus as ProjectApiResponse['status'],
    startDate: raw.startDate ?? undefined,
    deadline: raw.endDate ?? undefined,
    stations: [
      {
        station: stationId,
        index: 0,
        assignedTo: raw.assignedTo.map((u) => ({
          _id: u.id,
          firstName: u.firstName ?? undefined,
          lastName: u.lastName ?? undefined,
        })),
        dueDate: raw.endDate ?? undefined,
        startDate: raw.startDate ?? undefined,
        designStatus: raw.designStatus ?? 'NOT_SUBMITTED',
      },
    ],
  } as ProjectApiResponse;
}

function sortNewestFirst(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => (b.rawCreatedAt ?? '').localeCompare(a.rawCreatedAt ?? ''));
}

type UseWorkstationProjectsParams = Pick<
  WorkstationDataState,
  | 'workstationId'
  | 'isDesignWorkstationRoute'
  | 'isFulfillmentWorkstation'
  | 'isOmoleFinishedStore'
  | 'dashboard'
  | 'designStatusesResponse'
  | 'designStationTransfersResponse'
  | 'productionStationTransfersResponse'
  | 'productionBuckets'
> & {
  activeTab: string;
  search: string;
};

export function useWorkstationProjects({
  workstationId,
  activeTab,
  search,
  isDesignWorkstationRoute,
  isFulfillmentWorkstation,
  isOmoleFinishedStore,
  dashboard,
  designStatusesResponse,
  designStationTransfersResponse,
  productionStationTransfersResponse,
  productionBuckets,
}: UseWorkstationProjectsParams) {
  const currentUserProfile = useAuthStore((s) => s.currentUserProfile);

  const filterForStaff = useCallback(
    (projects: Project[]): Project[] => {
      if (currentUserProfile?.role !== 'STAFF') return projects;
      if (!isDesignWorkstationRoute || !workstationId) return projects;
      const userId = currentUserProfile.id;
      return projects.filter((p) => {
        const ws = p.workstations.find((w) => w.id === workstationId);
        if (!ws) return false;
        const ids = ws.assignedToIds;
        if (!ids?.length) return false;
        return ids.includes(userId);
      });
    },
    [currentUserProfile, isDesignWorkstationRoute, workstationId],
  );

  const incomingProjects = useMemo(() => {
    if (productionBuckets) return filterForStaff(productionBuckets.incoming);
    const rawProjects = dashboard?.projects?.incoming ?? [];
    const projects = rawProjects.map(mapApiProjectToProject);

    const latestTransferDate = new Map<string, string>();
    for (const t of dashboard?.transfers?.incoming ?? []) {
      const pid = t.projectId ?? null;
      if (!pid) continue;
      const existing = latestTransferDate.get(pid);
      if (!existing || t.createdAt > existing) latestTransferDate.set(pid, t.createdAt);
    }
    const projectCreatedAt = new Map<string, string>();
    for (const p of rawProjects as Array<{ _id?: string; createdAt?: string }>) {
      if (p._id && p.createdAt) projectCreatedAt.set(p._id.toString(), p.createdAt);
    }

    const sorted = [...projects].sort((a, b) => {
      const da = latestTransferDate.get(a.id) ?? projectCreatedAt.get(a.id) ?? '';
      const db = latestTransferDate.get(b.id) ?? projectCreatedAt.get(b.id) ?? '';
      return db.localeCompare(da);
    });
    return filterForStaff(sorted);
  }, [dashboard, filterForStaff, productionBuckets]);

  const inProgressProjects = useMemo(
    () =>
      productionBuckets
        ? filterForStaff(productionBuckets.inProgress)
        : filterForStaff(sortNewestFirst((dashboard?.projects?.inProgress ?? []).map(mapApiProjectToProject))),
    [dashboard, filterForStaff, productionBuckets],
  );

  const pausedProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects?.paused ?? []).map(mapApiProjectToProject))),
    [dashboard, filterForStaff],
  );

  const transferredProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects?.transferred ?? []).map(mapApiProjectToProject))),
    [dashboard, filterForStaff],
  );

  const completedProjects = useMemo(
    () =>
      productionBuckets
        ? filterForStaff(productionBuckets.completed)
        : filterForStaff(sortNewestFirst((dashboard?.projects?.completed ?? []).map(mapApiProjectToProject))),
    [dashboard, filterForStaff, productionBuckets],
  );

  const designProjectsPool = useMemo(() => {
    if (!isDesignWorkstationRoute || !workstationId) return [];
    const projects = (designStatusesResponse?.projects ?? [])
      .map((raw) => normalizeDesignStatusProject(raw, workstationId))
      .map(mapApiProjectToProject);
    return filterForStaff(sortNewestFirst(projects));
  }, [designStatusesResponse, isDesignWorkstationRoute, workstationId, filterForStaff]);

  // Maps project id → status derived from dashboard bucket, used as fallback
  // when the project's own designStatus field is absent.
  const designBucketMap = useMemo(() => {
    const map = new Map<string, string>();
    if (!isDesignWorkstationRoute || !dashboard?.projects) return map;
    const tag = (arr: unknown[] | undefined, status: string) => {
      for (const p of arr ?? []) {
        const id = String((p as any)._id ?? (p as any).id ?? '');
        if (id && !map.has(id)) map.set(id, status);
      }
    };
    tag(dashboard.projects.incoming,    'INCOMING');
    tag(dashboard.projects.inProgress,  'IN_PROGRESS');
    tag(dashboard.projects.paused,      'IN_PROGRESS');
    tag(dashboard.projects.transferred, 'IN_REVIEW');
    tag(dashboard.projects.completed,   'ACCEPTED');
    tag(dashboard.projects.rejected,    'REJECTED');
    return map;
  }, [isDesignWorkstationRoute, dashboard]);

  const getProjectDesignStatus = useCallback(
    (p: Project): string =>
      getDesignStatusAtStation(p, workstationId!) ||
      designBucketMap.get(p.id) ||
      'NOT_SUBMITTED',
    [designBucketMap, workstationId],
  );

  const designTabList = useMemo(
    () => (isDesignWorkstationRoute ? [...DESIGN_WORKSTATION_TABS] : []),
    [isDesignWorkstationRoute],
  );

  const designRawStatusMap = useMemo(() => {
    const map = new Map<string, string>();
    if (!isDesignWorkstationRoute || !workstationId) return map;
    for (const p of designProjectsPool) map.set(p.id, getProjectDesignStatus(p));
    return map;
  }, [isDesignWorkstationRoute, workstationId, designProjectsPool, getProjectDesignStatus]);

  const incomingTransfers = useMemo(() => {
    if (isDesignWorkstationRoute) {
      return (designStationTransfersResponse?.transfers ?? []).filter(
        (t) => !isTransferAwaitingApproval(t),
      );
    }
    if (productionBuckets) {
      return (productionStationTransfersResponse?.transfers ?? []).filter(
        (t) => !isTransferAwaitingApproval(t),
      );
    }
    return (dashboard?.transfers?.incoming ?? [])
      .filter((t) => !isTransferAwaitingApproval(dashboardTransferToApiTransfer(t)))
      .map(dashboardTransferToApiTransfer);
  }, [isDesignWorkstationRoute, designStationTransfersResponse, productionBuckets, productionStationTransfersResponse, dashboard]);

  const outgoingTransfers = useMemo(
    () => (dashboard?.transfers?.outgoing ?? []).map(dashboardTransferToApiTransfer),
    [dashboard],
  );

  const allWorkstationProjects = useMemo(() => {
    if (productionBuckets) return filterForStaff(productionBuckets.all);
    const seen = new Set<string>();
    const result: Project[] = [];
    for (const p of [
      ...inProgressProjects,
      ...incomingProjects,
      ...pausedProjects,
      ...transferredProjects,
      ...completedProjects,
    ]) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        result.push(p);
      }
    }
    return result;
  }, [productionBuckets, filterForStaff, incomingProjects, inProgressProjects, pausedProjects, transferredProjects, completedProjects]);

  const projectStateMap = useMemo(() => {
    const map = new Map<string, string>();
    incomingProjects.forEach((p) => map.set(p.id, 'Incoming'));
    transferredProjects.forEach((p) => map.set(p.id, 'Transferred'));
    completedProjects.forEach((p) => map.set(p.id, 'Completed'));
    pausedProjects.forEach((p) => map.set(p.id, 'Paused'));
    inProgressProjects.forEach((p) => map.set(p.id, 'In Progress'));
    return map;
  }, [incomingProjects, inProgressProjects, pausedProjects, transferredProjects, completedProjects]);

  const getProjectState = useCallback(
    (id: string): string | null => projectStateMap.get(id) ?? null,
    [projectStateMap],
  );

  const projectIdsWithOutgoingTransfers = useMemo(() => {
    const ids = new Set<string>();
    (dashboard?.transfers?.outgoing ?? []).forEach((t: any) => {
      const pid = t.projectId ?? null;
      if (pid) ids.add(pid);
    });
    return ids;
  }, [dashboard]);

  const tabCounts = useMemo(() => {
    if (isFulfillmentWorkstation) {
      return {
        'Pending Delivery': completedProjects.filter((p) => p.status === 'Completed').length,
        Delivered: completedProjects.filter((p) => p.status === 'Delivered').length,
      };
    }
    if (isOmoleFinishedStore) {
      return {
        'In Progress': transferredProjects.length,
        Completed: completedProjects.length,
      };
    }
    if (isDesignWorkstationRoute && workstationId) {
      const counts: Record<string, number> = { All: 0 };
      for (const tab of DESIGN_WORKSTATION_TABS) {
        if (tab !== 'All') counts[tab] = 0;
      }
      for (const p of designProjectsPool) {
        counts.All += 1;
        if (p.status === 'On Hold') {
          counts['Paused Designs'] = (counts['Paused Designs'] ?? 0) + 1;
        } else {
          const s = getProjectDesignStatus(p);
          const tabLabel = DESIGN_STATUS_TAB_LABEL[s] ?? formatDesignStatusLabel(s);
          counts[tabLabel] = (counts[tabLabel] ?? 0) + 1;
        }
      }
      return counts;
    }
    return {
      All:
        incomingProjects.length +
        inProgressProjects.length +
        pausedProjects.length +
        transferredProjects.length +
        completedProjects.length,
      Incoming: incomingProjects.length,
      'In Progress': inProgressProjects.length,
      Completed: completedProjects.length,
    };
  }, [
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    isDesignWorkstationRoute,
    workstationId,
    designProjectsPool,
    incomingProjects,
    inProgressProjects,
    pausedProjects,
    transferredProjects,
    completedProjects,
    getProjectDesignStatus,
  ]);

  const workstationProjects = useMemo(() => {
    if (isFulfillmentWorkstation) {
      if (activeTab === 'Pending Delivery') return completedProjects.filter((p) => p.status === 'Completed');
      if (activeTab === 'Delivered') return completedProjects.filter((p) => p.status === 'Delivered');
      return [];
    }
    if (isOmoleFinishedStore) {
      if (activeTab === 'Completed') return completedProjects;
      if (activeTab === 'In Progress') return transferredProjects;
      return [];
    }
    if (isDesignWorkstationRoute && workstationId) {
      if (activeTab === 'All') return [...designProjectsPool];
      if (activeTab === 'Paused Designs') return designProjectsPool.filter((p) => p.status === 'On Hold');
      return designProjectsPool.filter(
        (p) =>
          p.status !== 'On Hold' &&
          (DESIGN_STATUS_TAB_LABEL[getProjectDesignStatus(p)] ??
            formatDesignStatusLabel(getProjectDesignStatus(p))) === activeTab,
      );
    }
    if (activeTab === 'All') return allWorkstationProjects;
    if (activeTab === 'Incoming') return incomingProjects;
    if (activeTab === 'In Progress') return inProgressProjects;
    if (activeTab === 'Completed') return completedProjects;
    return [];
  }, [
    activeTab,
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    isDesignWorkstationRoute,
    workstationId,
    designProjectsPool,
    incomingProjects,
    inProgressProjects,
    pausedProjects,
    transferredProjects,
    completedProjects,
    allWorkstationProjects,
    getProjectDesignStatus,
  ]);

  const fulfillmentPipelineProjects = useMemo(() => {
    if (!isFulfillmentWorkstation) return [];
    return [...incomingProjects, ...inProgressProjects, ...pausedProjects, ...transferredProjects];
  }, [isFulfillmentWorkstation, incomingProjects, inProgressProjects, pausedProjects, transferredProjects]);

  const projectBucketMap = useMemo(() => {
    const map = new Map<string, string>();
    if (isDesignWorkstationRoute && workstationId) {
      designProjectsPool.forEach((p) => {
        map.set(p.id, formatDesignStatusLabel(getProjectDesignStatus(p)));
      });
      return map;
    }
    incomingProjects.forEach((p) => map.set(p.id, 'Incoming'));
    transferredProjects.forEach((p) => map.set(p.id, 'Transferred'));
    completedProjects.forEach((p) => map.set(p.id, 'Completed'));
    pausedProjects.forEach((p) => map.set(p.id, 'Paused'));
    inProgressProjects.forEach((p) => map.set(p.id, 'In Progress'));
    return map;
  }, [
    isDesignWorkstationRoute,
    workstationId,
    designProjectsPool,
    incomingProjects,
    inProgressProjects,
    pausedProjects,
    transferredProjects,
    completedProjects,
    getProjectDesignStatus,
  ]);

  const submitDesignInProgressOptions = useMemo(() => {
    if (isDesignWorkstationRoute && workstationId) {
      return designProjectsPool
        .filter((p) => {
          const s = getProjectDesignStatus(p);
          return s === 'IN_PROGRESS' || s === 'REJECTED';
        })
        .map((p) => ({ id: p.id, name: p.name }));
    }
    return inProgressProjects.map((p) => ({ id: p.id, name: p.name }));
  }, [isDesignWorkstationRoute, workstationId, designProjectsPool, inProgressProjects, getProjectDesignStatus]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProjects = useMemo(
    () => searchProjects(workstationProjects, normalizedSearch),
    [workstationProjects, normalizedSearch],
  );

  return {
    incomingProjects,
    inProgressProjects,
    pausedProjects,
    transferredProjects,
    completedProjects,
    designProjectsPool,
    designTabList,
    designRawStatusMap,
    incomingTransfers,
    outgoingTransfers,
    allWorkstationProjects,
    projectStateMap,
    getProjectState,
    projectIdsWithOutgoingTransfers,
    tabCounts,
    workstationProjects,
    fulfillmentPipelineProjects,
    projectBucketMap,
    submitDesignInProgressOptions,
    filteredProjects,
  };
}
