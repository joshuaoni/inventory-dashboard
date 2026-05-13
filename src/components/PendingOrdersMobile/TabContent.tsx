import { Box, Flex, Spinner, Text } from "@chakra-ui/react";
import { TransferCard } from "./TransferCard";
import { PendingJobCard, type PendingJobEntryMobile } from "./PendingJobCard";
import { PausedProjectCard } from "./PausedProjectCard";
import { PendingDesignCard, getDesignReviewRowId } from "./PendingDesignCard";
import { getTransferId, type TransferApiResponse } from "../../api/transfers";
import type { ProjectApiResponse } from "../../api/projects";
import type { DesignReviewApiResponse } from "../../api/designReviews";
import type { TabId } from "./usePendingOrdersMobile";

interface TabContentProps {
  activeTab: TabId;
  isTabLoading: boolean;
  // transfers
  orders: TransferApiResponse[];
  filteredOrders: TransferApiResponse[];
  onApprove: (order: TransferApiResponse) => void;
  onReject: (order: TransferApiResponse, reason?: string) => void;
  onStartJobTransfer?: (order: TransferApiResponse, e: React.MouseEvent) => void;
  actingTransferId: string | null;
  isApprovePending: boolean;
  isRejectPending: boolean;
  personnels: { id: string; name: string; workstationIds?: string[] }[];
  workstations: { id: string; name: string; category?: string }[];
  // design jobs
  pendingDesignJobs: PendingJobEntryMobile[];
  filteredDesignJobs: PendingJobEntryMobile[];
  // production jobs
  pendingProductionJobs: PendingJobEntryMobile[];
  filteredProductionJobs: PendingJobEntryMobile[];
  // paused
  pausedProjects: ProjectApiResponse[];
  filteredPaused: ProjectApiResponse[];
  onApprovePause?: (id: string) => void;
  onRejectPause?: (id: string, reason?: string) => void;
  actingPauseProjectId?: string | null;
  isPauseApprovePending?: boolean;
  isPauseRejectPending?: boolean;
  // design reviews
  pendingDesignReviews: DesignReviewApiResponse[];
  filteredDesigns: DesignReviewApiResponse[];
  onApproveDesign?: (
    review: DesignReviewApiResponse,
    toStationId?: string,
    reassignToUserId?: string,
  ) => void;
  onRejectDesign?: (review: DesignReviewApiResponse, reason?: string) => void;
  actingDesignReviewId?: string | null;
}

export function TabContent({
  activeTab,
  isTabLoading,
  orders,
  filteredOrders,
  onApprove,
  onReject,
  onStartJobTransfer,
  actingTransferId,
  isApprovePending,
  isRejectPending,
  personnels,
  workstations,
  pendingDesignJobs,
  filteredDesignJobs,
  pendingProductionJobs,
  filteredProductionJobs,
  pausedProjects,
  filteredPaused,
  onApprovePause,
  onRejectPause,
  actingPauseProjectId,
  isPauseApprovePending,
  isPauseRejectPending,
  pendingDesignReviews,
  filteredDesigns,
  onApproveDesign,
  onRejectDesign,
  actingDesignReviewId,
}: TabContentProps) {
  if (isTabLoading) {
    return (
      <Flex py={8} justify="center" align="center" gap={3}>
        <Spinner size="lg" />
        <Text color="#4A5565">Loading...</Text>
      </Flex>
    );
  }

  if (activeTab === "Pending transfers") {
    if (filteredOrders.length === 0) {
      return (
        <Box py={8}>
          <Text color="#4A5565" textAlign="center">
            {orders.length === 0 ? "No pending transfer orders." : "No orders match your search."}
          </Text>
        </Box>
      );
    }
    return (
      <>
        {filteredOrders.map((order) => (
          <TransferCard
            key={getTransferId(order)}
            order={order}
            onApprove={() => onApprove(order)}
            onReject={(reason) => onReject(order, reason)}
            onStartJob={onStartJobTransfer ? (e) => onStartJobTransfer(order, e) : undefined}
            personnels={personnels}
            isApproving={isApprovePending && actingTransferId === getTransferId(order)}
            isRejecting={isRejectPending && actingTransferId === getTransferId(order)}
          />
        ))}
      </>
    );
  }

  if (activeTab === "Pending design jobs") {
    if (filteredDesignJobs.length === 0) {
      return (
        <Box py={8}>
          <Text color="#4A5565" textAlign="center">
            {pendingDesignJobs.length === 0
              ? "No pending design jobs."
              : "No design jobs match your search."}
          </Text>
        </Box>
      );
    }
    return (
      <>
        {filteredDesignJobs.map((job) => (
          <PendingJobCard
            key={`${job.project.id}-${job.stationId}`}
            job={job}
            workstations={workstations}
            personnels={personnels}
          />
        ))}
      </>
    );
  }

  if (activeTab === "Pending production jobs") {
    if (filteredProductionJobs.length === 0) {
      return (
        <Box py={8}>
          <Text color="#4A5565" textAlign="center">
            {pendingProductionJobs.length === 0
              ? "No pending production jobs."
              : "No production jobs match your search."}
          </Text>
        </Box>
      );
    }
    return (
      <>
        {filteredProductionJobs.map((job) => (
          <PendingJobCard
            key={`${job.project.id}-${job.stationId}`}
            job={job}
            workstations={workstations}
            personnels={personnels}
          />
        ))}
      </>
    );
  }

  if (activeTab === "Paused projects") {
    if (filteredPaused.length === 0) {
      return (
        <Box py={8}>
          <Text color="#4A5565" textAlign="center">
            {pausedProjects.length === 0
              ? "No pending pause requests."
              : "No pause requests match your search."}
          </Text>
        </Box>
      );
    }
    return (
      <>
        {filteredPaused.map((project) => (
          <PausedProjectCard
            key={project._id}
            project={project}
            onApprove={() => onApprovePause?.(project._id)}
            onReject={(reason) => onRejectPause?.(project._id, reason)}
            personnels={personnels}
            isApproving={isPauseApprovePending && actingPauseProjectId === project._id}
            isRejecting={isPauseRejectPending && actingPauseProjectId === project._id}
          />
        ))}
      </>
    );
  }

  if (activeTab === "Pending designs") {
    if (filteredDesigns.length === 0) {
      return (
        <Box py={8}>
          <Text color="#4A5565" textAlign="center">
            {pendingDesignReviews.length === 0
              ? "No pending design reviews."
              : "No design reviews match your search."}
          </Text>
        </Box>
      );
    }
    return (
      <>
        {filteredDesigns.map((review) => (
          <PendingDesignCard
            key={getDesignReviewRowId(review)}
            review={review}
            workstations={workstations}
            personnels={personnels}
            onApprove={(toStationId, reassignToUserId) =>
              onApproveDesign?.(review, toStationId, reassignToUserId)
            }
            onReject={(reason) => onRejectDesign?.(review, reason)}
            isActing={actingDesignReviewId === getDesignReviewRowId(review)}
          />
        ))}
      </>
    );
  }

  return null;
}
