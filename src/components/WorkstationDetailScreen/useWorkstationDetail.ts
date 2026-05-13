import {
  useState,
  useMemo,
  useEffect,
  useLayoutEffect,
  useCallback,
  useRef,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { useMediaQuery } from '@chakra-ui/react';
import { useWorkstationStore } from '../../store/workstationStore';
import { useRecentItemsStore } from '../../store/recentItemsStore';
import { mapApiProjectToProject, type Project } from '../../store/projectStore';
import { useAuthStore } from '../../store/authStore';
import { useProjectStore } from '../../store';
import { searchProjects } from '../ProjectScreen/utils';
import { fetchStationById, fetchStationDashboard } from '../../api/workstations';
import { isTransferAwaitingApproval } from '../../api/transfers';
import { queryKeys } from '../../queries/queryKeys';
import {
  mergeStationDashboardProjectRows,
  getDesignStatusAtStation,
  formatDesignStatusLabel,
  DESIGN_STATUS_ORDER,
} from '../../utils/designWorkstationStatus';
import {
  STANDARD_TABS,
  FULFILLMENT_TABS,
  OMOLE_FINISHED_STORE_TABS,
} from './constants';
import {
  isFulfillmentWorkstationName,
  isOmoleFinishedStoreName,
  dashboardTransferToApiTransfer,
  mapStationToWorkstationData,
} from './helpers';

export function useWorkstationDetail() {
  const { workstationId } = useParams<{ workstationId: string }>();
  const queryClient = useQueryClient();
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);
  const navigate = useNavigate();

  const { workstations } = useWorkstationStore();
  const { currentUserProfile } = useAuthStore();
  const token = useAuthStore((s) => s.token);
  const openSuccessPopup = useProjectStore((s) => s.openSuccessPopup);

  const canDeliverCompleted =
    currentUserProfile?.role === 'ADMIN' || currentUserProfile?.role === 'MANAGER';

  const [activeTab, setActiveTab] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkMenuOpen, setBulkMenuOpen] = useState(false);
  const [bulkMenuPos, setBulkMenuPos] = useState<{ top: number; left: number } | null>(null);
  const bulkBtnRef = useRef<HTMLDivElement>(null);
  const [submitDesignOpen, setSubmitDesignOpen] = useState(false);
  const [submitDesignProjectId, setSubmitDesignProjectId] = useState<string | undefined>(
    undefined,
  );
  const [deliverTarget, setDeliverTarget] = useState<Project | null>(null);

  const workstationFromStore = workstations.find((ws) => ws.id === workstationId);

  const {
    data: stationResponse,
    isLoading: isLoadingStation,
    error: stationError,
  } = useQuery({
    queryKey: queryKeys.workstations.station(workstationId!, token),
    queryFn: () => fetchStationById(workstationId!, token ?? undefined),
    enabled: !!workstationId && !workstationFromStore,
  });

  const fetchedWorkstation = stationResponse?.station
    ? mapStationToWorkstationData(stationResponse.station)
    : null;
  const workstation = workstationFromStore ?? fetchedWorkstation;

  const isFulfillmentWorkstation = isFulfillmentWorkstationName(workstation?.name);
  const isOmoleFinishedStore = isOmoleFinishedStoreName(workstation?.name);

  const isDesignWorkstationRoute = useMemo(() => {
    if (!workstation) return false;
    if (workstation.stationType === 'design') return true;
    const cat = workstation.category && String(workstation.category).toLowerCase().includes('design');
    const name = workstation.name && String(workstation.name).toLowerCase().includes('design');
    return Boolean(cat || name);
  }, [workstation]);

  const tabs = isFulfillmentWorkstation
    ? [...FULFILLMENT_TABS]
    : isOmoleFinishedStore
      ? [...OMOLE_FINISHED_STORE_TABS]
      : isDesignWorkstationRoute
        ? ['All']  // design tabs are dynamic; use designTabList from the hook return
        : [...STANDARD_TABS];

  useLayoutEffect(() => {
    if (!workstation?.name) return;
    if (isFulfillmentWorkstationName(workstation.name)) setActiveTab('Pending Delivery');
    else if (isOmoleFinishedStoreName(workstation.name)) setActiveTab('In Progress');
    else setActiveTab('All');
  }, [workstationId, workstation?.name]);

  useEffect(() => {
    // Design workstations have dynamic tabs — skip validation to avoid resetting
    if (isDesignWorkstationRoute) return;
    const valid = isFulfillmentWorkstation
      ? (FULFILLMENT_TABS as readonly string[]).includes(activeTab)
      : isOmoleFinishedStore
        ? (OMOLE_FINISHED_STORE_TABS as readonly string[]).includes(activeTab)
        : (STANDARD_TABS as readonly string[]).includes(activeTab);
    if (valid) return;
    if (isFulfillmentWorkstation) setActiveTab('Pending Delivery');
    else if (isOmoleFinishedStore) setActiveTab('In Progress');
    else setActiveTab('All');
  }, [workstationId, activeTab, isFulfillmentWorkstation, isOmoleFinishedStore, isDesignWorkstationRoute]);

  const addRecentWorkstation = useRecentItemsStore((s) => s.addRecentWorkstation);
  useEffect(() => {
    if (workstation?.id && workstation?.name) {
      addRecentWorkstation(workstation.id, workstation.name);
    }
  }, [workstation?.id, workstation?.name, addRecentWorkstation]);

  const { data: dashboard, isLoading: isLoadingDashboard } = useQuery({
    queryKey: queryKeys.workstations.dashboard(workstationId!, token),
    queryFn: () => fetchStationDashboard(workstationId!, token ?? undefined),
    enabled: !!workstationId && !!token,
  });

  useEffect(() => {
    if (currentUserProfile?.role === 'STAFF' && workstationId) {
      const assignedStationIds = currentUserProfile.stations?.map((s) => s.id || s._id) || [];
      if (!assignedStationIds.includes(workstationId)) {
        if (assignedStationIds.length > 0) {
          navigate(`/workstation/${assignedStationIds[0]}`, { replace: true });
        } else {
          navigate('/staff/no-workstation', { replace: true });
        }
      }
    }
  }, [currentUserProfile, workstationId, navigate]);

  const sortNewestFirst = (projects: ReturnType<typeof mapApiProjectToProject>[]) =>
    [...projects].sort((a, b) => (b.rawCreatedAt ?? '').localeCompare(a.rawCreatedAt ?? ''));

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
    const rawProjects = dashboard?.projects.incoming ?? [];
    const projects = rawProjects.map(mapApiProjectToProject);

    const latestTransferDate = new Map<string, string>();
    for (const t of dashboard?.transfers.incoming ?? []) {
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
  }, [dashboard, filterForStaff]);

  const inProgressProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects.inProgress ?? []).map(mapApiProjectToProject))),
    [dashboard, filterForStaff],
  );
  const pausedProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects.paused ?? []).map(mapApiProjectToProject))),
    [dashboard, filterForStaff],
  );
  const transferredProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects.transferred ?? []).map(mapApiProjectToProject))),
    [dashboard, filterForStaff],
  );
  const completedProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects.completed ?? []).map(mapApiProjectToProject))),
    [dashboard, filterForStaff],
  );
  const rejectedProjects = useMemo(
    () => filterForStaff(sortNewestFirst((dashboard?.projects.rejected ?? []).map(mapApiProjectToProject))),
    [dashboard, filterForStaff],
  );

  const designProjectsPool = useMemo(() => {
    if (!isDesignWorkstationRoute || !dashboard || !workstationId) return [];
    const merged = mergeStationDashboardProjectRows(dashboard.projects);
    return filterForStaff(sortNewestFirst(merged.map(mapApiProjectToProject)));
  }, [dashboard, isDesignWorkstationRoute, workstationId, filterForStaff]);

  // Maps project id → status derived from dashboard bucket, used as fallback
  // when the project's own designStatus field is absent.
  const designBucketMap = useMemo(() => {
    const map = new Map<string, string>();
    if (!isDesignWorkstationRoute || !dashboard) return map;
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

  const designTabList = useMemo(() => {
    if (!isDesignWorkstationRoute) return [];
    const present = new Set<string>();
    for (const p of designProjectsPool) present.add(getProjectDesignStatus(p));
    const ordered = [
      ...DESIGN_STATUS_ORDER.filter((s) => present.has(s)),
      ...[...present].filter((s) => !(DESIGN_STATUS_ORDER as readonly string[]).includes(s)),
    ].map(formatDesignStatusLabel);
    return ['All', ...ordered];
  }, [isDesignWorkstationRoute, designProjectsPool, getProjectDesignStatus]);

  const incomingTransfers = useMemo(
    () =>
      (dashboard?.transfers.incoming ?? [])
        .filter((t) => !isTransferAwaitingApproval(dashboardTransferToApiTransfer(t)))
        .map(dashboardTransferToApiTransfer),
    [dashboard],
  );
  const outgoingTransfers = useMemo(
    () => (dashboard?.transfers.outgoing ?? []).map(dashboardTransferToApiTransfer),
    [dashboard],
  );

  const allWorkstationProjects = useMemo(() => {
    const seen = new Set<string>();
    const result: ReturnType<typeof mapApiProjectToProject>[] = [];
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
  }, [incomingProjects, inProgressProjects, pausedProjects, transferredProjects, completedProjects]);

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
    (dashboard?.transfers.outgoing ?? []).forEach((t: any) => {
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
      const rawCounts = new Map<string, number>();
      let total = 0;
      for (const p of designProjectsPool) {
        const s = getProjectDesignStatus(p);
        rawCounts.set(s, (rawCounts.get(s) ?? 0) + 1);
        total++;
      }
      const counts: Record<string, number> = { All: total };
      for (const s of DESIGN_STATUS_ORDER) {
        if (rawCounts.has(s)) counts[formatDesignStatusLabel(s)] = rawCounts.get(s)!;
      }
      for (const [s, c] of rawCounts) {
        if (!(DESIGN_STATUS_ORDER as readonly string[]).includes(s))
          counts[formatDesignStatusLabel(s)] = c;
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
    rejectedProjects,
    completedProjects,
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
      if (activeTab === 'All') {
        return [...designProjectsPool];
      }
      return designProjectsPool.filter(
        (p) => formatDesignStatusLabel(getProjectDesignStatus(p)) === activeTab,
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
    rejectedProjects,
    completedProjects,
    allWorkstationProjects,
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
    rejectedProjects,
    completedProjects,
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
  }, [isDesignWorkstationRoute, workstationId, designProjectsPool, inProgressProjects]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProjects = useMemo(
    () => searchProjects(workstationProjects, normalizedSearch),
    [workstationProjects, normalizedSearch],
  );

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSearch('');
    setSelectedIds([]);
  };

  const handleExport = () => {
    const selected = filteredProjects.filter((p) => selectedIds.includes(p.id));
    const targets = selected.length > 0 ? selected : filteredProjects;
    const rows = targets.map((p) => {
      const ws = p.workstations.find((w) => w.id === workstationId);
      const assignedTo = ws?.assignedTo?.join('; ') ?? '';
      const status = projectStateMap.get(p.id) ?? '';
      return [p.name, assignedTo, p.quantityAtStation ?? '', p.dateStarted ?? '', p.deadline ?? '', status]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = ['Project Name,Assigned To,Quantity,Start Date,End Date,Status', ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workstation?.name ?? 'workstation'}-projects.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setBulkMenuOpen(false);
  };

  const getSearchPlaceholder = () => {
    const tabText = activeTab === 'All' ? 'all' : activeTab.toLowerCase();
    return `Search ${tabText} projects`;
  };

  return {
    workstationId,
    queryClient,
    isMobile,
    workstation,
    isLoadingStation,
    stationError,
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    isDesignWorkstationRoute,
    tabs,
    activeTab,
    setActiveTab,
    handleTabChange,
    search,
    setSearch,
    selectedIds,
    setSelectedIds,
    bulkMenuOpen,
    setBulkMenuOpen,
    bulkMenuPos,
    setBulkMenuPos,
    bulkBtnRef,
    submitDesignOpen,
    setSubmitDesignOpen,
    submitDesignProjectId,
    setSubmitDesignProjectId,
    deliverTarget,
    setDeliverTarget,
    canDeliverCompleted,
    token,
    openSuccessPopup,
    currentUserProfile,
    incomingProjects,
    inProgressProjects,
    pausedProjects,
    transferredProjects,
    completedProjects,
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
    isLoadingDashboard,
    designProjectsPool,
    designTabList,
    submitDesignInProgressOptions,
    filteredProjects,
    getSearchPlaceholder,
    handleExport,
  };
}

export type WorkstationDetailState = ReturnType<typeof useWorkstationDetail>;
