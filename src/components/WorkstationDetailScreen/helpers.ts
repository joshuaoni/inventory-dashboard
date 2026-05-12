import type { StationApiResponse, StationDashboardTransfer } from '../../api/workstations';
import type { TransferApiResponse } from '../../api/transfers';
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
  };
}
