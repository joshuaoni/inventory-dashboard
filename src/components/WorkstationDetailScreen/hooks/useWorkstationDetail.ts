import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useMediaQuery } from '@chakra-ui/react';
import { useAuthStore } from '../../../store/authStore';
import { useProjectStore } from '../../../store';
import { useWorkstationData } from './useWorkstationData';
import { useWorkstationUIState } from './useWorkstationUIState';
import { useWorkstationProjects } from './useWorkstationProjects';
import { useStaffWorkstationGuard } from './useStaffWorkstationGuard';

export function useWorkstationDetail() {
  const queryClient = useQueryClient();
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);
  const { currentUserProfile } = useAuthStore();
  const openSuccessPopup = useProjectStore((s) => s.openSuccessPopup);

  useStaffWorkstationGuard();

  const dataState = useWorkstationData();
  const {
    workstationId,
    workstation,
    isLoadingStation,
    stationError,
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    isDesignWorkstationRoute,
    isProductionWorkstationRoute,
    token,
    dashboard,
    isLoadingDashboard: isLoadingDashboardRaw,
    designStatusesResponse,
    isLoadingDesignStatuses,
    designStationTransfersResponse,
    productionStationTransfersResponse,
    productionBuckets,
    isLoadingPipeline,
    pipelinePage,
    setPipelinePage,
    pipelineTotalPages,
    pipelineQuantityByProject,
  } = dataState;

  const uiState = useWorkstationUIState({
    workstationId,
    workstationName: workstation?.name,
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    isDesignWorkstationRoute,
  });
  const {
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
  } = uiState;

  const projectsState = useWorkstationProjects({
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
  });
  const {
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
  } = projectsState;

  const canDeliverCompleted =
    currentUserProfile?.role === 'ADMIN' || currentUserProfile?.role === 'MANAGER';

  const isLoadingDashboard = isDesignWorkstationRoute
    ? isLoadingDesignStatuses
    : isProductionWorkstationRoute
      ? isLoadingPipeline
      : isLoadingDashboardRaw;

  const handleExport = useCallback(() => {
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
  }, [filteredProjects, selectedIds, workstationId, workstation, projectStateMap, setBulkMenuOpen]);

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
    isProductionWorkstationRoute,
    pipelineQuantityByProject,
    pipelinePage,
    setPipelinePage,
    pipelineTotalPages,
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
    designRawStatusMap,
    submitDesignInProgressOptions,
    filteredProjects,
    handleExport,
  };
}

export type WorkstationDetailState = ReturnType<typeof useWorkstationDetail>;
