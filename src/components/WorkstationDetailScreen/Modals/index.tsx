import { useQueryClient } from '@tanstack/react-query';
import { SubmitDesign } from '../../SubmitDesign';
import { DeliverProjectModal } from './DeliverProjectModal';
import { queryKeys } from '../../../queries/queryKeys';
import type { StationDashboardResponse } from '../../../api/workstations';
import type { WorkstationDetailState } from '../hooks/useWorkstationDetail';

type WorkstationModalsProps = Pick<
  WorkstationDetailState,
  | 'submitDesignOpen'
  | 'setSubmitDesignOpen'
  | 'submitDesignProjectId'
  | 'setSubmitDesignProjectId'
  | 'submitDesignInProgressOptions'
  | 'deliverTarget'
  | 'setDeliverTarget'
  | 'workstationId'
  | 'token'
  | 'openSuccessPopup'
  | 'activeTab'
  | 'handleTabChange'
>;

export function WorkstationModals({
  submitDesignOpen,
  setSubmitDesignOpen,
  submitDesignProjectId,
  setSubmitDesignProjectId,
  submitDesignInProgressOptions,
  deliverTarget,
  setDeliverTarget,
  workstationId,
  token,
  openSuccessPopup,
  activeTab,
  handleTabChange,
}: WorkstationModalsProps) {
  const queryClient = useQueryClient();

  const handleDesignSubmitSuccess = () => {
    // Optimistic update: move the project from inProgress → transferred immediately
    // so the UI reflects IN_REVIEW status without waiting for the refetch.
    if (submitDesignProjectId && workstationId) {
      const projectId = submitDesignProjectId;
      const dashboardKey = queryKeys.workstations.dashboard(workstationId, token);

      queryClient.setQueryData<StationDashboardResponse>(dashboardKey, (old) => {
        if (!old) return old;
        const matchesProject = (p: any) =>
          String(p._id ?? p.id ?? '') === String(projectId);

        const project = old.projects.inProgress.find(matchesProject);
        if (!project) return old;

        // Also update the project's station designStatus so getDesignStatusAtStation
        // returns IN_REVIEW immediately (it takes priority over designBucketMap).
        const updatedProject = Array.isArray((project as any).stations)
          ? {
              ...project,
              stations: (project as any).stations.map((st: any) => {
                const stId =
                  typeof st.station === 'string'
                    ? st.station
                    : (st.station?._id ?? st.station?.id ?? '');
                return String(stId) === String(workstationId)
                  ? { ...st, designStatus: 'IN_REVIEW' }
                  : st;
              }),
            }
          : project;

        return {
          ...old,
          projects: {
            ...old.projects,
            inProgress: old.projects.inProgress.filter((p) => !matchesProject(p)),
            transferred: [updatedProject, ...(old.projects.transferred ?? [])],
          },
        };
      });
    }

    // Background refetch to sync accurate server state for both workstation types
    void queryClient.refetchQueries({
      queryKey: queryKeys.workstations.dashboardRoot(),
    });
    void queryClient.refetchQueries({
      queryKey: queryKeys.workstations.designStatusesRoot(),
    });

    if (activeTab !== 'All') {
      handleTabChange?.('In Review Designs');
    }
  };

  return (
    <>
      {submitDesignOpen && (
        <SubmitDesign
          stationId={workstationId!}
          projectId={submitDesignProjectId}
          projectOptions={submitDesignInProgressOptions}
          onClose={() => {
            setSubmitDesignOpen(false);
            setSubmitDesignProjectId(undefined);
          }}
          onSuccess={handleDesignSubmitSuccess}
        />
      )}
      {deliverTarget != null && (
        <DeliverProjectModal
          key={deliverTarget.id}
          project={deliverTarget}
          onClose={() => setDeliverTarget(null)}
          onSuccess={() => {
            openSuccessPopup('Project marked as delivered.');
            void queryClient.invalidateQueries({
              queryKey: queryKeys.projects.byStation(workstationId!, token),
            });
            void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
          }}
        />
      )}
    </>
  );
}
