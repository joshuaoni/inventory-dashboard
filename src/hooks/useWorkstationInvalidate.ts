import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../store/authStore";
import { queryKeys } from "../queries/queryKeys";

export function useWorkstationInvalidate(workstationId: string | null | undefined) {
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);

  return async () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.transfers.all() });
    queryClient.invalidateQueries({ queryKey: queryKeys.transfers.allList() });
    queryClient.invalidateQueries({ queryKey: queryKeys.transfers.toStation() });
    queryClient.invalidateQueries({ queryKey: queryKeys.transfers.fromStation() });
    queryClient.invalidateQueries({ queryKey: queryKeys.projects.byStationRoot() });
    queryClient.invalidateQueries({ queryKey: queryKeys.projects.pendingJobsRoot() });
    queryClient.invalidateQueries({ queryKey: queryKeys.workstations.dashboardRoot() });
    queryClient.invalidateQueries({ queryKey: queryKeys.workstations.designStatusesRoot() });
    queryClient.invalidateQueries({ queryKey: queryKeys.workstations.pipelineProjectsRoot() });
    if (workstationId) {
      queryClient.invalidateQueries({ queryKey: queryKeys.transfers.byStation(workstationId, token) });
    }
    if (token && workstationId) {
      await Promise.all([
        queryClient.refetchQueries({ queryKey: queryKeys.transfers.toStation(workstationId, token), exact: true }),
        queryClient.refetchQueries({ queryKey: queryKeys.projects.byStation(workstationId, token), exact: true }),
        queryClient.refetchQueries({ queryKey: queryKeys.workstations.dashboard(workstationId, token), exact: true }),
        queryClient.refetchQueries({ queryKey: queryKeys.workstations.designStatuses(workstationId, token), exact: true }),
        queryClient.refetchQueries({ queryKey: queryKeys.workstations.pipelineProjects(workstationId, token), exact: true }),
      ]);
    }
  };
}
