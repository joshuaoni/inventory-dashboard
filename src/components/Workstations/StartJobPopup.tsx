import { useState } from "react";
import { Box, Text, Image, Flex, Portal } from "@chakra-ui/react";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import playIcon from "../../assets/play.svg";
import { useProjectStore } from "../../store/projectStore";
import { useAuthStore } from "../../store/authStore";
import { receiveTransfer, type TransferApiResponse } from "../../api/transfers";
import { startProjectAtStation, startDesignProject } from "../../api/projects";
import { useWorkstationInvalidate } from "../../hooks/useWorkstationInvalidate";

export const StartJobPopup = () => {
  const {
    closeStartJobPopup,
    selectedProjectForStartJob,
    openTransferOrder,
    startJobActiveTab,
    startJobIncomingTransfers,
    startJobWorkstationId,
    startJobActionMode,
  } = useProjectStore();
  const { openSuccessPopup } = useProjectStore();
  const token = useAuthStore((s) => s.token);
  const invalidateAndRefetch = useWorkstationInvalidate(startJobWorkstationId);
  const [isReceiving, setIsReceiving] = useState(false);

  const handleStartJob = async () => {
    if (!selectedProjectForStartJob || !startJobWorkstationId) return;

    // Design workstation, project not yet started → start-design (admin / team lead only).
    if (startJobActionMode === "design-project") {
      setIsReceiving(true);
      try {
        await startDesignProject(selectedProjectForStartJob.id, token ?? undefined);
        await invalidateAndRefetch();
        closeStartJobPopup();
        openSuccessPopup("Job started successfully. Project moved to In Progress.");
      } catch (err: unknown) {
        openSuccessPopup("Error", err instanceof Error ? err.message : String(err));
      } finally {
        setIsReceiving(false);
      }
      return;
    }

    // Design workstation, project already started → receive the incoming transfer.
    if (startJobActionMode === "design-receive") {
      const transfer = startJobIncomingTransfers.find((t) => {
        const pid = (t as TransferApiResponse & { projectId?: string }).projectId
          ?? (typeof t.project === "string" ? t.project : (t.project?._id ?? t.project?.id));
        const isMatch = pid === selectedProjectForStartJob.id;
        const isReceivable = t.status === "PENDING" || t.status === "IN_TRANSIT" || t.status === "PAUSED";
        return isMatch && isReceivable;
      });

      if (!transfer) {
        closeStartJobPopup();
        openSuccessPopup("Error", "No incoming transfer found for this project. Ask an admin to send it.");
        return;
      }

      setIsReceiving(true);
      try {
        const safeQty = Math.max(1, transfer.quantity ?? 1);
        await receiveTransfer(
          (transfer as TransferApiResponse & { id?: string }).id ?? transfer._id,
          token ?? undefined,
          safeQty,
        );
        await invalidateAndRefetch();
        closeStartJobPopup();
        openSuccessPopup("Transfer received. Project moved to In Progress.");
      } catch (err: unknown) {
        openSuccessPopup("Error", err instanceof Error ? err.message : String(err));
      } finally {
        setIsReceiving(false);
      }
      return;
    }

    // Non-design workstation: receive a transfer or start at this station.
    if (startJobActiveTab === "Incoming") {
      // Group incoming transfers at THIS station for THIS project
      const incomingForProjectAtStation = startJobIncomingTransfers.filter(
        (transfer: TransferApiResponse) => {
          const projectId = (transfer as TransferApiResponse & { projectId?: string }).projectId;
          if (projectId) return projectId === selectedProjectForStartJob.id;
          if (!transfer.project) return false;
          if (typeof transfer.project === "string") return transfer.project === selectedProjectForStartJob.id;
          const pid = transfer.project._id ?? transfer.project.id;
          return pid === selectedProjectForStartJob.id;
        },
      );

      if (incomingForProjectAtStation.length === 0) {
        if (selectedProjectForStartJob.status !== "Not Started") {
          openSuccessPopup("Error", "No incoming transfer found for this project. Ask an admin to send materials first.");
          closeStartJobPopup();
          return;
        }
        setIsReceiving(true);
        try {
          await startProjectAtStation(selectedProjectForStartJob.id, startJobWorkstationId, token ?? undefined);
          await invalidateAndRefetch();
          closeStartJobPopup();
          openSuccessPopup("Job started successfully. Project moved to In Progress.");
        } catch (err: unknown) {
          openSuccessPopup("Error", err instanceof Error ? err.message : String(err));
        } finally {
          setIsReceiving(false);
        }
        return;
      }

      const projectTransfer = incomingForProjectAtStation.find(
        (t) => t.status === "PENDING" || t.status === "IN_TRANSIT" || t.status === "PAUSED",
      );

      if (projectTransfer) {
        setIsReceiving(true);
        try {
          const safeQty = Math.max(1, projectTransfer.quantity ?? 1);
          await receiveTransfer(
            (projectTransfer as TransferApiResponse & { id?: string }).id ?? projectTransfer._id,
            token ?? undefined,
            safeQty,
          );
          await invalidateAndRefetch();
          closeStartJobPopup();
          openSuccessPopup("Transfer received. Project moved to In Progress.");
        } catch (err: unknown) {
          openSuccessPopup("Error", err instanceof Error ? err.message : String(err));
        } finally {
          setIsReceiving(false);
        }
        return;
      }

      closeStartJobPopup();
      openSuccessPopup("Notice", "This transfer has already been received or is not in a receivable state.");
      return;
    }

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
