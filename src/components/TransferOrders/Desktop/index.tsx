import { Box, Flex, Text } from "@chakra-ui/react";
import { TransferOrdersTable } from "../../TransferOrdersTable";
import { PausedProjectsTable } from "../../PausedProjectsTable";
import { PendingDesignsTable } from "../../PendingDesignsTable";
import { PendingJobsTable } from "../../PendingJobsTable";
import { ReadyForProductionModal } from "../../ProjectScreen/ProjectsTable";
import { DESKTOP_TABS, type useTransferOrders } from "../useTransferOrders";

type DesktopProps = ReturnType<typeof useTransferOrders>;

export function TransferOrdersDesktop({
  pendingApprovalOrders,
  pausedProjects,
  pendingDesignReviews,
  pendingDesignJobs,
  pendingProductionStationJobs,
  pendingJobsForTab,
  workstations,
  workstationsMapped,
  personnelsMapped,
  isLoading,
  isLoadingProjects,
  isLoadingDesignReviews,
  isLoadingPendingJobs,
  desktopTab,
  setDesktopTab,
  actingPauseProjectId,
  actingDesignReviewId,
  actingMarkDesignCompleteProjectId,
  readyForProductionTarget,
  setReadyForProductionTarget,
  isAdmin,
  approveMutation,
  rejectMutation,
  approvePauseMutation,
  rejectPauseMutation,
  approveDesignMutation,
  rejectDesignMutation,
  markDesignCompleteMutation,
  handleProductionModalSuccess,
  openStartJobPopup,
  handleStartJobFromTransfer,
}: DesktopProps) {
  const tabCount = (tab: (typeof DESKTOP_TABS)[number]) => {
    if (tab === "Production Transfers") return pendingApprovalOrders.length;
    if (tab === "Design Queue") return pendingDesignJobs.length;
    if (tab === "Production Queue") return pendingProductionStationJobs.length;
    if (tab === "Paused Requests") return pausedProjects.length;
    if (tab === "Design Approval") return pendingDesignReviews.length;
    return 0;
  };

  return (
    <>
      <Flex borderBottom="1px solid #E2E8F0" mb={4}>
        {DESKTOP_TABS.map((tab) => {
          const isActive = tab === desktopTab;
          const count = tabCount(tab);
          return (
            <Box
              key={tab}
              py={2}
              px={4}
              cursor="pointer"
              borderBottom={isActive ? "2px solid #102B3D" : "2px solid transparent"}
              onClick={() => setDesktopTab(tab)}
              mr={2}>
              <Text
                fontSize="14px"
                fontWeight={isActive ? 600 : 400}
                color={isActive ? "#111723" : "#4A5565"}>
                {tab} {count > 0 ? `(${count})` : ""}
              </Text>
            </Box>
          );
        })}
      </Flex>

      {desktopTab === "Production Transfers" && (
        <>
          <TransferOrdersTable
            orders={pendingApprovalOrders}
            isLoading={isLoading}
            isApproving={approveMutation.isPending}
            isRejecting={rejectMutation.isPending}
            onApprove={(order) => approveMutation.mutate(order)}
            onReject={(order) => rejectMutation.mutate({ order })}
            onStartJob={handleStartJobFromTransfer}
          />
        </>
      )}

      {(desktopTab === "Design Queue" || desktopTab === "Production Queue") && (
        <PendingJobsTable
          entries={pendingJobsForTab}
          isLoading={isLoadingPendingJobs}
          onMoveToProduction={(project) => setReadyForProductionTarget(project)}
          onStartJob={(project, e, mode, transfers, stationId, actionMode) =>
            openStartJobPopup(project, e, mode, transfers, stationId, actionMode)
          }
          workstations={workstationsMapped}
          personnels={personnelsMapped}
        />
      )}

      {desktopTab === "Paused Requests" && (
        <PausedProjectsTable
          projects={pausedProjects}
          isLoading={isLoadingProjects}
          onApprove={(id) => approvePauseMutation.mutate(id)}
          onReject={(id, reason) => rejectPauseMutation.mutate({ projectId: id, reason })}
          actingProjectId={actingPauseProjectId}
          workstations={workstations}
        />
      )}

      {desktopTab === "Design Approval" && (
        <PendingDesignsTable
          reviews={pendingDesignReviews}
          isLoading={isLoadingDesignReviews}
          onApprove={(review, toStationId, reassignToUserId) =>
            approveDesignMutation.mutate({ review, toStationId, reassignToUserId })
          }
          onReject={(review, reason, reassignToUserId) =>
            rejectDesignMutation.mutate({ review, reason, reassignToUserId })
          }
          actingReviewId={actingDesignReviewId}
          workstations={workstationsMapped}
          personnels={personnelsMapped}
          showMarkDesignComplete={isAdmin}
          onMarkDesignComplete={(review) => markDesignCompleteMutation.mutate({ review })}
          actingMarkCompleteProjectId={actingMarkDesignCompleteProjectId}
        />
      )}

      {readyForProductionTarget && (
        <ReadyForProductionModal
          project={readyForProductionTarget}
          onClose={() => setReadyForProductionTarget(null)}
          onSuccess={handleProductionModalSuccess}
        />
      )}
    </>
  );
}
