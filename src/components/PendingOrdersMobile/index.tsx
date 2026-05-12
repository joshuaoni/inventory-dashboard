import { createPortal } from "react-dom";
import { Box, Flex, Text } from "@chakra-ui/react";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { Filter } from "../ui/Filter";
import { TabContent } from "./TabContent";
import { type PendingJobEntryMobile } from "./PendingJobCard";
import { type TransferApiResponse } from "../../api/transfers";
import type { ProjectApiResponse } from "../../api/projects";
import type { DesignReviewApiResponse } from "../../api/designReviews";
import { TABS, usePendingOrdersMobile } from "./usePendingOrdersMobile";

export type { PendingJobEntryMobile };

interface PendingOrdersMobileProps {
  orders: TransferApiResponse[];
  isLoading?: boolean;
  onApprove: (order: TransferApiResponse) => void;
  onReject: (order: TransferApiResponse, reason?: string) => void;
  onStartJobTransfer?: (order: TransferApiResponse, e: React.MouseEvent) => void;
  actingTransferId: string | null;
  isApprovePending: boolean;
  isRejectPending: boolean;
  pendingDesignJobs?: PendingJobEntryMobile[];
  pendingProductionJobs?: PendingJobEntryMobile[];
  isLoadingPendingJobs?: boolean;
  pausedProjects?: ProjectApiResponse[];
  isLoadingPaused?: boolean;
  onApprovePause?: (projectId: string) => void;
  onRejectPause?: (projectId: string, reason?: string) => void;
  actingPauseProjectId?: string | null;
  isPauseApprovePending?: boolean;
  isPauseRejectPending?: boolean;
  workstations?: { id: string; name: string; category?: string }[];
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
  pendingDesignReviews?: DesignReviewApiResponse[];
  isLoadingDesignReviews?: boolean;
  onApproveDesign?: (
    review: DesignReviewApiResponse,
    toStationId?: string,
    reassignToUserId?: string,
  ) => void;
  onRejectDesign?: (review: DesignReviewApiResponse, reason?: string) => void;
  actingDesignReviewId?: string | null;
  showMarkDesignComplete?: boolean;
  onMarkDesignComplete?: (review: DesignReviewApiResponse) => void;
  actingMarkDesignCompleteProjectId?: string | null;
}

export const PendingOrdersMobile = ({
  orders,
  isLoading = false,
  onApprove,
  onReject,
  onStartJobTransfer,
  actingTransferId,
  isApprovePending,
  isRejectPending,
  pendingDesignJobs = [],
  pendingProductionJobs = [],
  isLoadingPendingJobs = false,
  pausedProjects = [],
  isLoadingPaused = false,
  onApprovePause,
  onRejectPause,
  actingPauseProjectId,
  isPauseApprovePending,
  isPauseRejectPending,
  workstations = [],
  personnels = [],
  pendingDesignReviews = [],
  isLoadingDesignReviews = false,
  onApproveDesign,
  onRejectDesign,
  actingDesignReviewId,
}: PendingOrdersMobileProps) => {
  const {
    search,
    setSearch,
    activeTab,
    setActiveTab,
    filterStation,
    setFilterStation,
    filterOpen,
    filterPos,
    filterBtnRef,
    filterPanelRef,
    stationOptions,
    filteredOrders,
    filteredDesignJobs,
    filteredProductionJobs,
    filteredPaused,
    filteredDesigns,
    isTabLoading,
    counts,
    openFilter,
  } = usePendingOrdersMobile({
    orders,
    pendingDesignJobs,
    pendingProductionJobs,
    pausedProjects,
    pendingDesignReviews,
    workstations,
    isLoading,
    isLoadingPendingJobs,
    isLoadingPaused,
    isLoadingDesignReviews,
  });

  return (
    <Box bg="white" minH="100vh">
      <Box pt={7} pb={3}>
        <Text fontSize="24px" fontWeight={600} color="#111723" mb={4}>
          Pending approvals
        </Text>
        <Flex gap={2} align="center" mb={4}>
          <Meta4ERPInputField
            flex={1}
            placeholder="Search by project name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Box ref={filterBtnRef} position="relative" flexShrink={0}>
            <Box position="relative" display="inline-block">
              <Filter onClick={openFilter} />
              {filterStation && (
                <Box
                  position="absolute"
                  top="-4px"
                  right="-4px"
                  w="10px"
                  h="10px"
                  borderRadius="full"
                  bg="#1447E6"
                  border="2px solid white"
                />
              )}
            </Box>
            {filterOpen &&
              filterPos &&
              stationOptions.length > 0 &&
              createPortal(
                <Box
                  ref={filterPanelRef}
                  position="fixed"
                  style={{ top: `${filterPos.top}px`, right: `${filterPos.right}px` }}
                  bg="white"
                  border="1px solid #E2E8F0"
                  borderRadius="12px"
                  boxShadow="0 8px 24px rgba(0,0,0,0.12)"
                  zIndex={9999}
                  minW="200px"
                  p={3}>
                  <Text
                    fontSize="12px"
                    fontWeight={600}
                    color="#4A5565"
                    mb={2}
                    textTransform="uppercase"
                    letterSpacing="0.05em">
                    Station
                  </Text>
                  <Flex direction="column" gap={1}>
                    {filterStation && (
                      <Box
                        px={3}
                        py={1.5}
                        borderRadius="full"
                        cursor="pointer"
                        bg="#F1F5F9"
                        onClick={() => {
                          setFilterStation("");
                          openFilter();
                        }}>
                        <Text fontSize="13px" color="#4A5565">
                          Clear filter
                        </Text>
                      </Box>
                    )}
                    {stationOptions.map((s) => (
                      <Box
                        key={s}
                        px={3}
                        py={1.5}
                        borderRadius="full"
                        cursor="pointer"
                        bg={filterStation === s ? "#102A3C" : "#F1F5F9"}
                        onClick={() => {
                          setFilterStation(filterStation === s ? "" : s);
                          openFilter();
                        }}>
                        <Text
                          fontSize="13px"
                          color={filterStation === s ? "white" : "#111723"}
                          fontWeight={filterStation === s ? 600 : 400}>
                          {s}
                        </Text>
                      </Box>
                    ))}
                  </Flex>
                </Box>,
                document.body,
              )}
          </Box>
        </Flex>
      </Box>

      <Flex
        overflowX="auto"
        gap={2}
        pb={3}
        css={{ "&::-webkit-scrollbar": { display: "none" }, scrollbarWidth: "none" }}>
        {TABS.map((tab) => {
          const isActive = tab === activeTab;
          const count = counts[tab];
          return (
            <Box
              key={tab}
              flexShrink={0}
              px={5}
              py={2.5}
              borderRadius="full"
              bg={isActive ? "#102A3C" : "#F1F5F9"}
              cursor="pointer"
              onClick={() => setActiveTab(tab)}>
              <Text
                fontSize="13px"
                fontWeight={500}
                color={isActive ? "white" : "#4A5565"}
                whiteSpace="nowrap">
                {tab}
                {count > 0 ? ` (${count})` : ""}
              </Text>
            </Box>
          );
        })}
      </Flex>

      <Box py={4}>
        <TabContent
          activeTab={activeTab}
          isTabLoading={isTabLoading}
          orders={orders}
          filteredOrders={filteredOrders}
          onApprove={onApprove}
          onReject={onReject}
          onStartJobTransfer={onStartJobTransfer}
          actingTransferId={actingTransferId}
          isApprovePending={isApprovePending}
          isRejectPending={isRejectPending}
          personnels={personnels}
          workstations={workstations}
          pendingDesignJobs={pendingDesignJobs}
          filteredDesignJobs={filteredDesignJobs}
          pendingProductionJobs={pendingProductionJobs}
          filteredProductionJobs={filteredProductionJobs}
          pausedProjects={pausedProjects}
          filteredPaused={filteredPaused}
          onApprovePause={onApprovePause}
          onRejectPause={onRejectPause}
          actingPauseProjectId={actingPauseProjectId}
          isPauseApprovePending={isPauseApprovePending}
          isPauseRejectPending={isPauseRejectPending}
          pendingDesignReviews={pendingDesignReviews}
          filteredDesigns={filteredDesigns}
          onApproveDesign={onApproveDesign}
          onRejectDesign={onRejectDesign}
          actingDesignReviewId={actingDesignReviewId}
        />
      </Box>
    </Box>
  );
};
