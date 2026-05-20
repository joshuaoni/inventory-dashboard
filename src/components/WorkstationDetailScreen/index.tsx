import { Box, Flex, Text } from "@chakra-ui/react";
import { usePageLoading } from "../../hooks/usePageLoading";
import { Meta4Loader } from "../ui/Meta4Loader";
import { WorkstationMobileView } from "../WorkstationMobileView";
import { useWorkstationDetail } from "./hooks/useWorkstationDetail";
import { WorkstationDetailHeader } from "./Header";
import { WorkstationTabBar } from "./TabBar";
import { WorkstationContent } from "./Content";
import { WorkstationModals } from "./Modals";

export function WorkstationDetailScreen() {
  const detail = useWorkstationDetail();

  const {
    workstation,
    isLoadingStation,
    isLoadingDashboard,
    stationError,
    isMobile,
    isDesignWorkstationRoute,
    currentUserProfile,
    workstationId,
    tabs,
    designTabList,
    activeTab,
    tabCounts,
    handleTabChange,
    incomingTransfers,
    allWorkstationProjects,
    isFulfillmentWorkstation,
    isOmoleFinishedStore,
    designProjectsPool,
    designRawStatusMap,
    projectIdsWithOutgoingTransfers,
    getProjectState,
    canDeliverCompleted,
    setDeliverTarget,
    setSubmitDesignOpen,
    setSubmitDesignProjectId,
    submitDesignInProgressOptions,
  } = detail;

  usePageLoading(isLoadingStation && !workstation);
  if (isLoadingStation && !workstation) {
    return (
      <Flex minH="60vh" align="center" justify="center" bg="white">
        <Meta4Loader size={80} />
      </Flex>
    );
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
      <Box bg="#F7F9FC" minH="100vh">
        <WorkstationMobileView
          workstationName={workstation.name}
          tabCounts={tabCounts as Record<string, number>}
          isStaffUser={currentUserProfile?.role === "STAFF"}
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
          isLoadingDashboard={isLoadingDashboard}
          designWorkstation={isDesignWorkstationRoute}
          designProjectsPool={
            isDesignWorkstationRoute ? designProjectsPool : undefined
          }
          designRawStatusMap={
            isDesignWorkstationRoute ? designRawStatusMap : undefined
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
      />
      <WorkstationTabBar
        tabs={isDesignWorkstationRoute ? designTabList : tabs}
        activeTab={activeTab}
        tabCounts={tabCounts as Record<string, number>}
        onTabChange={handleTabChange}
      />
      <WorkstationContent {...detail} />
      <WorkstationModals {...detail} />
    </Box>
  );
}
