import type {
  StationApiResponse,
  StationDashboardTransfer,
  StationProjectRow,
} from '../../api/workstations';
import type { TransferApiResponse } from '../../api/transfers';
import type { ProjectApiResponse } from '../../api/projects';
import type { WorkstationData } from '../../store/workstationStore';

export function isFulfillmentWorkstationName(name: string | undefined): boolean {
  return name?.trim().toLowerCase() === 'fulfillment';
}

export function isOmoleFinishedStoreName(name: string | undefined): boolean {
  return name?.trim().toLowerCase() === 'omole-finished-store';
}

export function dashboardTransferToApiTransfer(t: StationDashboardTransfer): TransferApiResponse {
  return {
    _id: t.id,
    project: t.projectId ?? t.project ?? '',
    fromStation: t.fromStation
      ? ({ _id: t.fromStation.id, name: t.fromStation.name } as any)
      : undefined,
    toStation: t.toStation
      ? ({ _id: t.toStation.id, name: t.toStation.name } as any)
      : '',
    quantity: t.quantity,
    status: t.status as TransferApiResponse['status'],
    createdAt: t.createdAt,
    updatedAt: t.createdAt,
    pendingApproval: t.pendingApproval,
  };
}

/**
 * Convert a project row from `/api/transfers/metrics/stations/:id/projects`
 * (with nested `stations[]`) into a `ProjectApiResponse`-compatible object so
 * it flows through `mapApiProjectToProject`. All stations are preserved so the
 * Transfer Order popup can populate its destination dropdown.
 */
export function normalizePipelineProjectRow(
  row: StationProjectRow,
): ProjectApiResponse {
  const sortedStations = [...(row.stations ?? [])].sort(
    (a, b) => (a.stationIndex ?? 0) - (b.stationIndex ?? 0),
  );
  return {
    _id: row.projectId,
    projectName: row.projectName ?? '',
    projectCode: row.projectCode ?? undefined,
    status: (row.projectStatus ?? undefined) as ProjectApiResponse['status'],
    projectType: row.projectType ?? undefined,
    clientName: row.clientName ?? undefined,
    quantity: row.quantity ?? row.quantityOrdered ?? undefined,
    quantityOrdered: row.quantityOrdered ?? undefined,
    startDate: row.startDate ?? undefined,
    deadline: row.deadline ?? undefined,
    stations: sortedStations.map((s) => ({
      station: {
        _id: s.stationId,
        name: s.stationName ?? '',
        ...(s.stationType ? { stationType: s.stationType } : {}),
      },
      index: s.stationIndex ?? 0,
      quantity: s.quantityTransferred ?? 0,
    })),
  } as ProjectApiResponse;
}

export function mapStationToWorkstationData(api: StationApiResponse): WorkstationData {
  return {
    id: api._id,
    name: api.name,
    status: 'Active',
    activeProjects: 0,
    pausedProjects: 0,
    adminName: '',
    adminRole: '',
    notStarted: 0,
    active: 0,
    inProgress: 0,
    completed: 0,
    onHold: 0,
    incoming: 0,
    location: api.location,
    description: api.description,
    category: api.category,
    stationType: api.stationType ?? undefined,
  };
}
