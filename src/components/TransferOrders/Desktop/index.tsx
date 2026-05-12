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
  stats,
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
  handleStartJobFromTransfer,
  handleProductionModalSuccess,
  openStartJobPopup,
}: DesktopProps) {
  const tabCount = (tab: (typeof DESKTOP_TABS)[number]) => {
    if (tab === "Pending transfers") return pendingApprovalOrders.length;
    if (tab === "Pending design jobs") return pendingDesignJobs.length;
    if (tab === "Pending production jobs") return pendingProductionStationJobs.length;
    if (tab === "Paused projects") return pausedProjects.length;
    if (tab === "Pending designs") return pendingDesignReviews.length;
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
              borderBottom={isActive ? "2px solid #1447E6" : "2px solid transparent"}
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

      {desktopTab === "Pending transfers" && (
        <>
          <Text fontSize="13px" color="#4A5565" mb={3}>
            Currently {stats.totalOrders} pending with total quantity {stats.totalQuantity}.
          </Text>
          <TransferOrdersTable
            orders={pendingApprovalOrders}
            isLoading={isLoading}
            isApproving={approveMutation.isPending}
            isRejecting={rejectMutation.isPending}
            onApprove={(order) => approveMutation.mutate(order)}
            onReject={(order, reason) => rejectMutation.mutate({ order, reason })}
            onStartJob={handleStartJobFromTransfer}
            onBulkApprove={(orders) => orders.forEach((o) => approveMutation.mutate(o))}
            onBulkReject={(orders, reason) =>
              orders.forEach((o) => rejectMutation.mutate({ order: o, reason }))
            }
            workstationsList={workstationsMapped}
            personnelsList={personnelsMapped}
          />
        </>
      )}

      {(desktopTab === "Pending design jobs" || desktopTab === "Pending production jobs") && (
        <>
          {!isLoadingPendingJobs && pendingJobsForTab.length === 0 ? (
            <Text fontSize="14px" color="#4A5565">
              {desktopTab === "Pending design jobs"
                ? "No pending design jobs."
                : "No pending production jobs."}
            </Text>
          ) : (
            <PendingJobsTable
              isLoading={isLoadingPendingJobs}
              entries={pendingJobsForTab}
              onMoveToProduction={(project) => setReadyForProductionTarget(project)}
              onBulkMoveToProduction={(projects) =>
                projects.forEach((p) => setReadyForProductionTarget(p))
              }
              onStartJob={(project, e, mode, transfers, stationId, actionMode) =>
                openStartJobPopup(project, e, mode, transfers, stationId, actionMode)
              }
              workstations={workstationsMapped}
              personnels={personnelsMapped}
              onApproveRequest={(entry, toStationId, reassignToUserId) => {
                console.log("Approve design review:", entry, toStationId, reassignToUserId);
              }}
              onRejectRequest={(entry, reason, reassignToUserId) => {
                console.log("Reject request:", entry, reason, reassignToUserId);
              }}
            />
          )}
        </>
      )}

      {desktopTab === "Paused projects" && (
        <PausedProjectsTable
          projects={pausedProjects}
          isLoading={isLoadingProjects}
          onApprove={(id) => approvePauseMutation.mutate(id)}
          onReject={(id, reason) => rejectPauseMutation.mutate({ projectId: id, reason })}
          onBulkApprove={(projects) =>
            projects.forEach((p) => approvePauseMutation.mutate(p._id))
          }
          onBulkReject={(projects, reason) =>
            projects.forEach((p) => rejectPauseMutation.mutate({ projectId: p._id, reason }))
          }
          actingProjectId={actingPauseProjectId}
          workstations={workstations}
        />
      )}

      {desktopTab === "Pending designs" && (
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
          onBulkReject={(reviews, reason) =>
            reviews.forEach((review) => rejectDesignMutation.mutate({ review, reason }))
          }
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
