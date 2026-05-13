import { useState, useEffect } from "react";
import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { usePersonnelStore } from "../../store/personnelStore";
import { useWorkstationStore } from "../../store/workstationStore";
import { unassignTeamLeadFromStation } from "../../api/workstations";
import { useAuthStore } from "../../store/authStore";

export const UnassignTeamLead = () => {
  const {
    closeUnassignTeamLeadPopup,
    selectedPersonnelForUnassignTeamLead,
    fetchPersonnels,
    openSuccessPopup,
  } = usePersonnelStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const token = useAuthStore((s) => s.token);

  const [selectedStationIds, setSelectedStationIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (token) fetchWorkstations(token);
  }, [fetchWorkstations, token]);

  const currentLeadStations = workstations.filter((ws) =>
    (ws.teamLeadIds ?? (ws.teamLeadId ? [ws.teamLeadId] : [])).includes(
      selectedPersonnelForUnassignTeamLead?.id ?? "",
    ),
  );

  const stationOptions = currentLeadStations.map((ws) => ({
    label: ws.name,
    value: ws.id,
  }));

  const handleSubmit = async () => {
    if (!selectedPersonnelForUnassignTeamLead || !token) return;

    setIsLoading(true);
    setError(null);

    try {
      await Promise.all(
        selectedStationIds.map((stationId) =>
          unassignTeamLeadFromStation(
            stationId,
            selectedPersonnelForUnassignTeamLead.id,
            token,
          ),
        ),
      );

      closeUnassignTeamLeadPopup();
      await Promise.all([fetchPersonnels(token), fetchWorkstations(token, true)]);
      openSuccessPopup(
        "Team lead unassigned successfully",
        "The employee has been removed as team lead for the selected workstations.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to unassign team lead. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) closeUnassignTeamLeadPopup();
  };

  if (!selectedPersonnelForUnassignTeamLead) return null;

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
            Unassign Team Lead
          </Text>
          <Text color="#4A5565" fontSize="14px">
            Remove{" "}
            <Text as="span" fontWeight={600}>
              {selectedPersonnelForUnassignTeamLead.name}
            </Text>{" "}
            as team lead from one or more workstations.
          </Text>
        </Box>

        <Box mb={6}>
          {currentLeadStations.length === 0 ? (
            <Text fontSize="14px" color="#4A5565">
              This person is not currently a team lead for any workstation.
            </Text>
          ) : (
            <Box>
              <Text fontSize="14px" fontWeight={500} mb={2}>
                Stations currently led
              </Text>
              <Flex wrap="wrap" gap={2} mb={4}>
                {currentLeadStations.map((ws) => (
                  <Box
                    key={ws.id}
                    px={2}
                    py={1}
                    borderRadius="8px"
                    bg="#E7EBF0"
                    color="#101828"
                    fontSize="12px"
                    fontWeight={500}>
                    {ws.name}
                  </Box>
                ))}
              </Flex>
              <Meta4ERPSelect
                label="Select station(s) to unassign"
                options={stationOptions}
                placeholder="Select Workstations"
                value={selectedStationIds}
                onChange={(value) => setSelectedStationIds(value as string[])}
                multiple={true}
              />
            </Box>
          )}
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
            onClick={closeUnassignTeamLeadPopup}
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
            disabled={isLoading || selectedStationIds.length === 0 || currentLeadStations.length === 0}
            opacity={isLoading || selectedStationIds.length === 0 || currentLeadStations.length === 0 ? 0.5 : 1}
            cursor={
              isLoading || selectedStationIds.length === 0 || currentLeadStations.length === 0
                ? "not-allowed"
                : "pointer"
            }>
            {isLoading ? "Unassigning..." : "Unassign"}
          </Button>
        </Flex>
      </Box>
    </Box>
  );
};
