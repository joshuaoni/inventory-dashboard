import { useState, useEffect, useMemo } from "react";
import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { usePersonnelStore } from "../../store/personnelStore";
import { useWorkstationStore } from "../../store/workstationStore";
import { assignTeamLeads } from "../../api/workstations";
import { useAuthStore } from "../../store/authStore";

export const AssignTeamLead = () => {
  const {
    closeAssignTeamLeadPopup,
    selectedPersonnelForAssignTeamLead,
    fetchPersonnels,
    openSuccessPopup,
  } = usePersonnelStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const token = useAuthStore((s) => s.token);
  const [selectedStationIds, setSelectedStationIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const workstationOptions = useMemo(() => {
    if (!selectedPersonnelForAssignTeamLead) return [];

    const personnelId = selectedPersonnelForAssignTeamLead.id;
    const existingLeadStationIds = new Set(
      selectedPersonnelForAssignTeamLead.teamLeadStations.map((ws) => ws.id),
    );
    const existingLeadStationNames = new Set(
      selectedPersonnelForAssignTeamLead.teamLeadStations.map((ws) => ws.name),
    );

    const assignedStationIds = new Set(selectedPersonnelForAssignTeamLead.workstationIds);

    return workstations
      .filter((ws) => {
        if (!assignedStationIds.has(ws.id)) return false;

        const leadIds = ws.teamLeadIds ?? (ws.teamLeadId ? [ws.teamLeadId] : []);
        const isAlreadyLead =
          leadIds.includes(personnelId) ||
          existingLeadStationIds.has(ws.id) ||
          existingLeadStationNames.has(ws.name);

        return !isAlreadyLead;
      })
      .map((ws) => ({ label: ws.name, value: ws.id }));
  }, [selectedPersonnelForAssignTeamLead, workstations]);

  useEffect(() => {
    if (token) fetchWorkstations(token, true);
  }, [fetchWorkstations, token]);

  const handleSubmit = async () => {
    if (!selectedPersonnelForAssignTeamLead || !token) return;

    setIsLoading(true);
    setError(null);

    try {
      await assignTeamLeads(selectedPersonnelForAssignTeamLead.id, selectedStationIds, token);

      await Promise.all([
        fetchPersonnels(token, true),
        fetchWorkstations(token, true),
      ]);
      closeAssignTeamLeadPopup();
      openSuccessPopup(
        "Team lead assigned successfully",
        "Employee will be notified about their new role.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to assign team lead. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      closeAssignTeamLeadPopup();
    }
  };

  if (!selectedPersonnelForAssignTeamLead) return null;

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="rgba(0, 0, 0, 0.5)"
      zIndex={1000}
      display="flex"
      justifyContent="center"
      alignItems="center"
      p={4}
      overflowY="auto"
      onClick={handleBackdropClick}>
      <Box
        bg="white"
        color="#111723"
        borderRadius="16px"
        border="1px solid #D1D5DC"
        w="100%"
        maxW={{ base: "calc(100vw - 32px)", sm: "400px" }}
        maxH="90vh"
        overflowY="auto"
        p={6}
        my="auto"
        onClick={(e) => e.stopPropagation()}>
        <Box mb={6}>
          <Text fontSize="22px" fontWeight={500} mb={2}>
            Assign Team Lead
          </Text>
          <Text color="#4A5565" fontSize="14px">
            Assign{" "}
            <Text as="span" fontWeight={600}>
              {selectedPersonnelForAssignTeamLead.name}
            </Text>{" "}
            as team lead for one or more workstations.
          </Text>
        </Box>

        <Box mb={6}>
          <Meta4ERPSelect
            label="Workstations"
            options={workstationOptions}
            placeholder="Select Workstations"
            value={selectedStationIds}
            onChange={(value) => setSelectedStationIds(value as string[])}
            multiple={true}
          />
        </Box>

        {error && (
          <Box
            mb={4}
            p={3}
            bg="red.50"
            borderRadius="8px"
            border="1px solid red.200">
            <Text color="red.600" fontSize="14px">
              {error}
            </Text>
          </Box>
        )}

        <Flex gap={3} w="100%">
          <Button
            flex={1}
            color="#111723"
            border="1px solid #111723"
            borderRadius="10px"
            py={3}
            bg="transparent"
            _hover={{ bg: "#F8F8F8" }}
            onClick={closeAssignTeamLeadPopup}
            disabled={isLoading}>
            Cancel
          </Button>
          <Button
            flex={1}
            border="1px solid #111723"
            bg="#111723"
            color="#fff"
            borderRadius="10px"
            py={3}
            _hover={{ bg: "#0A0E14" }}
            onClick={handleSubmit}
            disabled={isLoading || selectedStationIds.length === 0}
            opacity={isLoading || selectedStationIds.length === 0 ? 0.5 : 1}
            cursor={
              isLoading || selectedStationIds.length === 0
                ? "not-allowed"
                : "pointer"
            }>
            {isLoading ? "Assigning..." : "Assign"}
          </Button>
        </Flex>
      </Box>
    </Box>
  );
};
