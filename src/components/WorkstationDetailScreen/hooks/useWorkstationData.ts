import { useMemo, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useWorkstationStore } from '../../../store/workstationStore';
import { useAuthStore } from '../../../store/authStore';
import { useRecentItemsStore } from '../../../store/recentItemsStore';
import { mapApiProjectToProject, type Project } from '../../../store/projectStore';
import {
  fetchStationById,
  fetchStationDashboard,
  fetchStationDesignStatuses,
  fetchStationPipelineProjects,
} from '../../../api/workstations';
import { fetchTransfersByStation } from '../../../api/transfers';
import { queryKeys } from '../../../queries/queryKeys';
import {
  isFulfillmentWorkstationName,
  isOmoleFinishedStoreName,
  mapStationToWorkstationData,
  normalizePipelineProjectRow,
} from '../helpers';

export function useWorkstationData() {
  const { workstationId } = useParams<{ workstationId: string }>();
  const token = useAuthStore((s) => s.token);
  const { workstations } = useWorkstationStore();
  const addRecentWorkstation = useRecentItemsStore((s) => s.addRecentWorkstation);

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

  const isProductionWorkstationRoute =
    workstation?.stationType === 'production' &&
    !isFulfillmentWorkstation &&
    !isOmoleFinishedStore &&
    !isDesignWorkstationRoute;

  // Guard all data queries until the workstation type is resolved — isDesignWorkstationRoute
  // is false while workstation is null, so without this guard the dashboard query would fire
  // for design workstations before we know the type.
  const workstationTypeKnown = !!workstation;

  useEffect(() => {
    if (workstation?.id && workstation?.name) {
      addRecentWorkstation(workstation.id, workstation.name);
    }
  }, [workstation?.id, workstation?.name, addRecentWorkstation]);

  const { data: dashboard, isLoading: isLoadingDashboard } = useQuery({
    queryKey: queryKeys.workstations.dashboard(workstationId!, token),
    queryFn: () => fetchStationDashboard(workstationId!, token ?? undefined),
    enabled: workstationTypeKnown && !isDesignWorkstationRoute && !isProductionWorkstationRoute && !!workstationId && !!token,
  });

  const { data: designStatusesResponse, isLoading: isLoadingDesignStatuses } = useQuery({
    queryKey: queryKeys.workstations.designStatuses(workstationId!, token),
    queryFn: () => fetchStationDesignStatuses(workstationId!, token ?? undefined),
    enabled: workstationTypeKnown && isDesignWorkstationRoute && !!workstationId && !!token,
    retry: false,
  });

  // Incoming transfers for design workstations — needed so staff can receive transfers
  // via receiveTransfer (any user is allowed at design stations).
  const { data: designStationTransfersResponse } = useQuery({
    queryKey: queryKeys.transfers.byStation(workstationId!, token),
    queryFn: () => fetchTransfersByStation(workstationId!, 'to', token ?? undefined),
    enabled: workstationTypeKnown && isDesignWorkstationRoute && !!workstationId && !!token,
  });

  // Incoming transfers for production workstations — needed to receive real inter-station
  // transfers at downstream stations (start-at-station is only for the first station).
  const { data: productionStationTransfersResponse } = useQuery({
    queryKey: queryKeys.transfers.byStation(workstationId!, token),
    queryFn: () => fetchTransfersByStation(workstationId!, 'to', token ?? undefined),
    enabled: workstationTypeKnown && isProductionWorkstationRoute && !!workstationId && !!token,
  });

  const PIPELINE_PAGE_SIZE = 20;
  const [pipelinePage, setPipelinePage] = useState(1);

  useEffect(() => { setPipelinePage(1); }, [workstationId]);

  const { data: pipelineProjects, isLoading: isLoadingPipeline } = useQuery({
    queryKey: queryKeys.workstations.pipelineProjects(workstationId!, token, pipelinePage),
    queryFn: () => fetchStationPipelineProjects(workstationId!, token ?? undefined, { page: pipelinePage, limit: PIPELINE_PAGE_SIZE }),
    enabled: workstationTypeKnown && isProductionWorkstationRoute && !!workstationId && !!token,
  });

  const pipelineTotalPages = useMemo(() => {
    if (!pipelineProjects?.totalCount) return 1;
    return Math.max(1, Math.ceil(pipelineProjects.totalCount / PIPELINE_PAGE_SIZE));
  }, [pipelineProjects?.totalCount]);

  const pipelineQuantityByProject = useMemo(() => {
    const map = new Map<string, { remaining: number; transferred: number; inTransit: number; index: number }>();
    if (!isProductionWorkstationRoute || !workstationId || !pipelineProjects) return map;
    for (const project of pipelineProjects.data) {
      const entry = project.stations?.find((s) => s.stationId === workstationId);
      if (!entry) continue;
      map.set(project.projectId, {
        remaining: entry.quantityRemaining ?? 0,
        transferred: entry.quantityTransferred ?? 0,
        inTransit: entry.quantityInTransit ?? 0,
        index: entry.stationIndex ?? 0,
      });
    }
    return map;
  }, [isProductionWorkstationRoute, workstationId, pipelineProjects]);

  /**
   * Production stations: bucket projects by the current station's transferStatus.
   * PENDING/IN_TRANSIT/RECEIVED → Incoming, IN_PROGRESS → In Progress,
   * TRANSFERRED/COMPLETED → Completed.
   */
  const productionBuckets = useMemo((): {
    incoming: Project[];
    inProgress: Project[];
    completed: Project[];
    all: Project[];
  } | null => {
    if (!isProductionWorkstationRoute || !workstationId || !pipelineProjects) return null;
    const incoming: Project[] = [];
    const inProgress: Project[] = [];
    const completed: Project[] = [];
    const all: Project[] = [];
    for (const row of pipelineProjects.data) {
      const here = row.stations?.find((s) => s.stationId === workstationId);
      if (!here) continue;
      const project = mapApiProjectToProject(normalizePipelineProjectRow(row));
      all.push(project);
      if (here.transferStatus === 'IN_PROGRESS') inProgress.push(project);
      else if (here.transferStatus === 'TRANSFERRED' || here.transferStatus === 'COMPLETED')
        completed.push(project);
      else incoming.push(project);
    }
    return { incoming, inProgress, completed, all };
  }, [isProductionWorkstationRoute, workstationId, pipelineProjects]);

  return {
    workstationId,
    workstation,
    isLoadingStation,
    stationError,
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    isDesignWorkstationRoute,
    isProductionWorkstationRoute,
    workstationTypeKnown,
    token,
    dashboard,
    isLoadingDashboard,
    designStatusesResponse,
    isLoadingDesignStatuses,
    designStationTransfersResponse,
    productionStationTransfersResponse,
    pipelineProjects,
    isLoadingPipeline,
    pipelinePage,
    setPipelinePage,
    pipelineTotalPages,
    pipelineQuantityByProject,
    productionBuckets,
  };
}

export type WorkstationDataState = ReturnType<typeof useWorkstationData>;
