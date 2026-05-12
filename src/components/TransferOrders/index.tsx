import { Box, Text } from "@chakra-ui/react";
import { useMediaQuery } from "@chakra-ui/react";
import { BreadCrumb } from "../ui/Breadcrumb";
import { PendingOrdersMobile } from "../PendingOrdersMobile";
import { TransferOrdersDesktop } from "./Desktop";
import { useTransferOrders } from "./useTransferOrders";

export function TransferOrders() {
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);
  const data = useTransferOrders();

  if (isMobile) {
    return (
      <PendingOrdersMobile
        orders={data.pendingApprovalOrders}
        isLoading={data.isLoading}
        onApprove={(order) => data.approveMutation.mutate(order)}
        onReject={(order, reason) => data.rejectMutation.mutate({ order, reason })}
        onStartJobTransfer={data.handleStartJobFromTransfer}
        actingTransferId={data.actingTransferId}
        isApprovePending={data.approveMutation.isPending}
        isRejectPending={data.rejectMutation.isPending}
        pendingDesignJobs={data.pendingDesignJobsForMobile}
        pendingProductionJobs={data.pendingProductionJobsForMobile}
        isLoadingPendingJobs={data.isLoadingPendingJobs}
        pausedProjects={data.pausedProjects}
        isLoadingPaused={data.isLoadingProjects}
        onApprovePause={(id) => data.approvePauseMutation.mutate(id)}
        onRejectPause={(id, reason) => data.rejectPauseMutation.mutate({ projectId: id, reason })}
        actingPauseProjectId={data.actingPauseProjectId}
        isPauseApprovePending={data.approvePauseMutation.isPending}
        isPauseRejectPending={data.rejectPauseMutation.isPending}
        workstations={data.workstationsMapped}
        personnels={data.personnelsMapped}
        pendingDesignReviews={data.pendingDesignReviews}
        isLoadingDesignReviews={data.isLoadingDesignReviews}
        onApproveDesign={(review, toStationId, reassignToUserId) =>
          data.approveDesignMutation.mutate({ review, toStationId, reassignToUserId })
        }
        onRejectDesign={(review, reason) =>
          data.rejectDesignMutation.mutate({ review, reason })
        }
        actingDesignReviewId={data.actingDesignReviewId}
        showMarkDesignComplete={data.isAdmin}
        onMarkDesignComplete={(review) => data.markDesignCompleteMutation.mutate({ review })}
        actingMarkDesignCompleteProjectId={data.actingMarkDesignCompleteProjectId}
      />
    );
  }

  return (
    <Box bg="white" minH="100vh" p={5}>
      <BreadCrumb segments={[{ label: "Pending Approvals" }]} />
      <Text fontSize="25px" fontWeight={600} color="#111723" mb={5} mt={7}>
        Pending approvals
      </Text>
      <TransferOrdersDesktop {...data} />
    </Box>
  );
}
