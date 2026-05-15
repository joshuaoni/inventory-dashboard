import { useState } from "react";
import { Box, Text, Image, Flex, Portal } from "@chakra-ui/react";
import { useQueryClient } from "@tanstack/react-query";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import playIcon from "../../assets/play.svg";
import { useProjectStore } from "../../store/projectStore";
import { useAuthStore } from "../../store/authStore";
import { queryKeys } from "../../queries/queryKeys";
import { receiveTransfer, type TransferApiResponse } from "../../api/transfers";
import { startProjectAtStation } from "../../api/projects";

export const StartJobPopup = () => {
  const {
    closeStartJobPopup,
    selectedProjectForStartJob,
    openTransferOrder,
    startJobActiveTab,
    startJobIncomingTransfers,
    startJobWorkstationId,
  } = useProjectStore();
  const { openSuccessPopup } = useProjectStore();
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const [isReceiving, setIsReceiving] = useState(false);

  const handleStartJob = async () => {
    // Incoming tab: either receive a transfer or (when there is no transfer yet) start job at this station
    if (
      startJobActiveTab === "Incoming" &&
      selectedProjectForStartJob &&
      startJobWorkstationId
    ) {
      // Group incoming transfers at THIS station for THIS project
      const incomingForProjectAtStation = startJobIncomingTransfers.filter(
        (transfer: TransferApiResponse) => {
          const t = transfer as any;
          // Dashboard transfers carry projectId (the real ID) and project (the name string).
          // Always prefer projectId when available.
          if (t.projectId) return t.projectId === selectedProjectForStartJob.id;
          if (!transfer.project) return false;
          const transferProjectId =
            typeof transfer.project === "string"
              ? transfer.project
              : transfer.project._id;
          return transferProjectId === selectedProjectForStartJob.id;
        },
      );

      // Case 1: No incoming transfers at this station for this project → treat as "start job" without transfer
      if (incomingForProjectAtStation.length === 0) {
        setIsReceiving(true);
        try {
          await startProjectAtStation(
            selectedProjectForStartJob.id,
            startJobWorkstationId,
            token ?? undefined,
          );
          queryClient.invalidateQueries({
            queryKey: queryKeys.transfers.all(),
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.transfers.allList(),
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.transfers.toStation(),
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.transfers.fromStation(),
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.projects.byStationRoot(),
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.projects.pendingJobsRoot(),
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.workstations.dashboardRoot(),
          });
          queryClient.invalidateQueries({
            queryKey: queryKeys.workstations.designStatusesRoot(),
          });
          if (token) {
            await Promise.all([
              queryClient.refetchQueries({
                queryKey: queryKeys.transfers.toStation(
                  startJobWorkstationId,
                  token,
                ),
                exact: true,
              }),
              queryClient.refetchQueries({
                queryKey: queryKeys.projects.byStation(
                  startJobWorkstationId,
                  token,
                ),
                exact: true,
              }),
              queryClient.refetchQueries({
                queryKey: queryKeys.workstations.dashboard(
                  startJobWorkstationId,
                  token,
                ),
                exact: true,
              }),
              queryClient.refetchQueries({
                queryKey: queryKeys.workstations.designStatuses(
                  startJobWorkstationId,
                  token,
                ),
                exact: true,
              }),
            ]);
          }
          closeStartJobPopup();
          openSuccessPopup(
            "Job started successfully. Project moved to In Progress.",
          );
        } catch (err: unknown) {
          console.error(
            "Failed to start job at station:",
            err instanceof Error ? err.message : String(err),
          );
          openSuccessPopup(
            "Error",
            err instanceof Error ? err.message : String(err),
          );
        } finally {
          setIsReceiving(false);
        }
        return;
      }

      // 2) Look for a receivable transfer (PENDING/IN_TRANSIT/PAUSED) for this project at this station
      const projectTransfer = incomingForProjectAtStation.find(
        (transfer: TransferApiResponse) => {
          const isReceivable =
            transfer.status === "PENDING" ||
            transfer.status === "IN_TRANSIT" ||
            transfer.status === "PAUSED";
          return isReceivable;
        },
      );

      if (projectTransfer) {
        setIsReceiving(true);
        try {
          await receiveTransfer(
            (projectTransfer as any).id ?? projectTransfer._id,
            token ?? undefined,
          );
          queryClient.invalidateQueries({ queryKey: ["transfers"] });
          queryClient.invalidateQueries({ queryKey: ["transfers-all"] });
          queryClient.invalidateQueries({ queryKey: ["transfersToStation"] });
          queryClient.invalidateQueries({ queryKey: ["transfersFromStation"] });
          queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
          queryClient.invalidateQueries({
            queryKey: ["projectsByStation-pendingJobs"],
          });
          queryClient.invalidateQueries({ queryKey: ["stationDashboard"] });
          queryClient.invalidateQueries({
            queryKey: queryKeys.workstations.designStatusesRoot(),
          });
          if (startJobWorkstationId && token) {
            await Promise.all([
              queryClient.refetchQueries({
                queryKey: ["transfersToStation", startJobWorkstationId, token],
                exact: true,
              }),
              queryClient.refetchQueries({
                queryKey: ["projectsByStation", startJobWorkstationId, token],
                exact: true,
              }),
              queryClient.refetchQueries({
                queryKey: ["stationDashboard", startJobWorkstationId, token],
                exact: true,
              }),
              queryClient.refetchQueries({
                queryKey: queryKeys.workstations.designStatuses(
                  startJobWorkstationId,
                  token,
                ),
                exact: true,
              }),
            ]);
          }
          closeStartJobPopup();
          openSuccessPopup(
            "Transfer received successfully. Project moved to In Progress.",
          );
        } catch (error: unknown) {
          console.error(
            "Failed to receive transfer:",
            error instanceof Error ? error.message : String(error),
          );
          openSuccessPopup(
            "Error",
            error instanceof Error ? error.message : String(error),
          );
        } finally {
          setIsReceiving(false);
        }
        return;
      }

      // 3) Any other transfer for this project at this station (already received / not receivable)
      const anyTransferForProject = incomingForProjectAtStation.length > 0;
      if (anyTransferForProject) {
        closeStartJobPopup();
        openSuccessPopup(
          "Notice",
          "This transfer has already been received or is not in a receivable state.",
        );
        return;
      }

      // 4) No receivable transfer and no matching transfer at this station
      closeStartJobPopup();
      openSuccessPopup(
        "Error",
        "No incoming transfer found for this project at this workstation.",
      );
      return;
    }

    // Not Incoming tab: open transfer order popup (for creating new transfers)
    if (startJobActiveTab !== "Incoming") {
      openTransferOrder();
      closeStartJobPopup(true);
    }
  };

  if (!selectedProjectForStartJob) return null;

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.4)"
        zIndex={2000}
        display="flex"
        alignItems={{ base: "flex-end", sm: "center" }}
        justifyContent="center"
        p={{ base: 0, sm: 4 }}
        onClick={() => closeStartJobPopup()}
      >
        <Box
          bg="white"
          color="#111723"
          borderRadius={{ base: "16px 16px 0 0", sm: "16px" }}
          border="1px solid #D1D5DC"
          w={{ base: "100%", sm: "450px" }}
          maxW={{ base: "100%", sm: "450px" }}
          maxH="90vh"
          overflowY="auto"
          p={6}
          zIndex={2001}
          boxShadow="0px 4px 12px rgba(0, 0, 0, 0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          display="flex"
          flexDirection="column"
          alignItems="center"
          textAlign="center"
        >
          <Image src={playIcon} alt="start" w={120} h={120} mb={4} />
          <Text fontSize="24px" fontWeight={600} color="#111723" mb={2}>
            Start Project
          </Text>
          <Text fontSize="18px" color="#4A5565" mb={8}>
            Are you sure you want to start this project?
          </Text>

          <Flex gap={2} w="100%">
            <Meta4ERPButton
              fontSize="16px"
              background="transparent"
              color="#5E7490"
              borderColor="#5E7490"
              py="6"
              variant="outline"
              onClick={() => closeStartJobPopup()}
              flex={1}
            >
              Cancel
            </Meta4ERPButton>
            <Meta4ERPButton
              py="6"
              fontSize="16px"
              onClick={handleStartJob}
              loading={isReceiving}
              flex={1}
            >
              Start
            </Meta4ERPButton>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};
