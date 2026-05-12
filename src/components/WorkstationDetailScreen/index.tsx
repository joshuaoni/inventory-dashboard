import { Box, Flex, Text } from "@chakra-ui/react";
import { LoadingScreen } from "../LoadingScreen";
import { WorkstationMobileView } from "../WorkstationMobileView";
import { useWorkstationDetail } from "./useWorkstationDetail";
import { WorkstationDetailHeader } from "./Header";
import { WorkstationTabBar } from "./TabBar";
import { WorkstationContent } from "./Content";
import { WorkstationModals } from "./Modals";

export function WorkstationDetailScreen() {
  const detail = useWorkstationDetail();

  const {
    workstation,
    isLoadingStation,
    stationError,
    isMobile,
    isDesignWorkstationRoute,
    currentUserProfile,
    workstationId,
    tabs,
    activeTab,
    tabCounts,
    handleTabChange,
    incomingTransfers,
    allWorkstationProjects,
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    designProjectsPool,
    projectIdsWithOutgoingTransfers,
    getProjectState,
    canDeliverCompleted,
    setDeliverTarget,
    setSubmitDesignOpen,
    setSubmitDesignProjectId,
    submitDesignInProgressOptions,
  } = detail;

  if (isLoadingStation && !workstation) {
    return <LoadingScreen message="Loading workstation..." />;
  }

  if (stationError && !workstation) {
    return (
      <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
        <Text fontSize="22px" fontWeight={500} color="red.500">
          {stationError instanceof Error
            ? stationError.message
            : "Failed to load workstation"}
        </Text>
      </Box>
    );
  }

  if (!workstation) {
    return (
      <Box p={{ base: 4, md: 5 }} bg="white" minH="100vh">
        <Text
          fontSize="22px"
          fontWeight={500}
          color={stationError ? "red.500" : "#111723"}>
          {stationError instanceof Error
            ? stationError.message
            : stationError
              ? "Failed to load workstation"
              : "Workstation not found"}
        </Text>
      </Box>
    );
  }

  if (isMobile) {
    const inFulfillmentPipeline = (p: (typeof allWorkstationProjects)[0]) =>
      p.status !== "Completed" &&
      p.status !== "Delivered" &&
      p.status !== "Archived";

    const incomingMobile = isFulfillmentWorkstation
      ? allWorkstationProjects.filter(
          (p) =>
            inFulfillmentPipeline(p) &&
            p.status !== "On Hold" &&
            getProjectState(p.id) === "Incoming",
        )
      : isOmoleFinishedStore
        ? []
        : allWorkstationProjects.filter(
            (p) =>
              p.status !== "On Hold" && getProjectState(p.id) === "Incoming",
          );

    const inProgressMobile = isFulfillmentWorkstation
      ? allWorkstationProjects.filter(
          (p) =>
            inFulfillmentPipeline(p) &&
            p.status !== "On Hold" &&
            getProjectState(p.id) === "In Progress",
        )
      : isOmoleFinishedStore
        ? allWorkstationProjects.filter(
            (p) =>
              p.status !== "Completed" &&
              p.status !== "On Hold" &&
              getProjectState(p.id) === "In Progress",
          )
        : allWorkstationProjects.filter(
            (p) =>
              p.status !== "On Hold" && getProjectState(p.id) === "In Progress",
          );

    const pausedMobile = isFulfillmentWorkstation
      ? allWorkstationProjects.filter((p) => {
          if (p.status !== "On Hold") return false;
          if (!inFulfillmentPipeline(p)) return false;
          return (
            getProjectState(p.id) !== null ||
            projectIdsWithOutgoingTransfers.has(p.id)
          );
        })
      : isOmoleFinishedStore
        ? []
        : allWorkstationProjects.filter((p) => {
            if (p.status !== "On Hold") return false;
            return (
              getProjectState(p.id) !== null ||
              projectIdsWithOutgoingTransfers.has(p.id)
            );
          });

    const transferredMobile = isFulfillmentWorkstation
      ? allWorkstationProjects.filter(
          (p) =>
            inFulfillmentPipeline(p) &&
            p.status !== "On Hold" &&
            projectIdsWithOutgoingTransfers.has(p.id),
        )
      : isOmoleFinishedStore
        ? []
        : allWorkstationProjects.filter(
            (p) =>
              p.status !== "On Hold" &&
              projectIdsWithOutgoingTransfers.has(p.id),
          );

    const completedMobileFulfillment = isFulfillmentWorkstation
      ? allWorkstationProjects.filter((p) => p.status === "Completed")
      : [];
    const deliveredMobileFulfillment = isFulfillmentWorkstation
      ? allWorkstationProjects.filter((p) => p.status === "Delivered")
      : [];

    return (
      <Box bg="white" minH="100vh" p={4}>
        {isDesignWorkstationRoute && (
          <Flex mb={3} alignItems="center" gap={2}>
            <Box
              as="span"
              px={2}
              py={0.5}
              fontSize="xs"
              fontWeight={600}
              borderRadius="full"
              bg="#E9EEF9"
              color="#4A5565">
              Design
            </Box>
          </Flex>
        )}
        {isDesignWorkstationRoute && currentUserProfile?.role === "STAFF" && (
          <Text fontSize="13px" color="#4A5565" mb={3}>
            Projects assigned to you at this station (or unassigned)
          </Text>
        )}
        <WorkstationMobileView
          incomingProjects={incomingMobile}
          inProgressProjects={inProgressMobile}
          pausedProjects={pausedMobile}
          transferredProjects={transferredMobile}
          workstationId={workstationId}
          incomingTransfers={incomingTransfers}
          fulfillmentStation={isFulfillmentWorkstation}
          fulfillmentCompletedProjects={completedMobileFulfillment}
          fulfillmentDeliveredProjects={deliveredMobileFulfillment}
          fulfillmentCanDeliverCompleted={canDeliverCompleted}
          onDeliverCompletedProject={(p) => setDeliverTarget(p)}
          omoleFinishedStore={isOmoleFinishedStore}
          designWorkstation={isDesignWorkstationRoute}
          designProjectsPool={
            isDesignWorkstationRoute ? designProjectsPool : undefined
          }
          onOpenSubmitDesign={
            isDesignWorkstationRoute
              ? (projectId) => {
                  setSubmitDesignProjectId(projectId);
                  setSubmitDesignOpen(true);
                }
              : undefined
          }
        />
        <WorkstationModals
          {...detail}
          submitDesignInProgressOptions={submitDesignInProgressOptions}
        />
      </Box>
    );
  }

  return (
    <Box bg="white" minH="100vh">
      <WorkstationDetailHeader
        workstation={workstation}
        isDesignWorkstation={isDesignWorkstationRoute}
        isStaffUser={currentUserProfile?.role === "STAFF"}
      />
      <WorkstationTabBar
        tabs={tabs}
        activeTab={activeTab}
        tabCounts={tabCounts as Record<string, number>}
        onTabChange={handleTabChange}
        isDesignWorkstation={isDesignWorkstationRoute}
      />
      <WorkstationContent {...detail} />
      <WorkstationModals {...detail} />
    </Box>
  );
}
