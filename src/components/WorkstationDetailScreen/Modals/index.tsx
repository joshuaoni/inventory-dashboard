import { useQueryClient } from '@tanstack/react-query';
import { SubmitDesign } from '../../SubmitDesign';
import { DeliverProjectModal } from './DeliverProjectModal';
import { queryKeys } from '../../../queries/queryKeys';
import type { WorkstationDetailState } from '../useWorkstationDetail';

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
}: WorkstationModalsProps) {
  const queryClient = useQueryClient();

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
          onSuccess={() => {
            void queryClient.invalidateQueries({
              queryKey: queryKeys.projects.byStation(workstationId!, token),
            });
          }}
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
