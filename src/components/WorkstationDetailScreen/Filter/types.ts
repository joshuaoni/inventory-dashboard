export interface WorkstationFilterState {
  assignee: string;
  startDate: string;
  endDate: string;
  statuses: string[];
}

export function defaultWorkstationFilter(): WorkstationFilterState {
  return { assignee: '', startDate: '', endDate: '', statuses: [] };
}

export function workstationFilterIsActive(f: WorkstationFilterState): boolean {
  return !!f.assignee || !!f.startDate || !!f.endDate || f.statuses.length > 0;
}
