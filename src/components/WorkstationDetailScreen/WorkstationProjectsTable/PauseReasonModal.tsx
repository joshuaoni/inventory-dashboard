import { useState } from "react";
import { Box, Text, Flex, Button, Textarea, Portal } from "@chakra-ui/react";
import { useAuthStore } from "../../../store/authStore";
import { requestPauseProject } from "../../../api/projects";
import type { Project } from "../../../store/projectStore";

export const PauseReasonModal = ({
  project,
  workstationId,
  isDirectPause,
  onClose,
  onSuccess,
}: {
  project: Project;
  workstationId: string;
  isDirectPause: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { token } = useAuthStore();

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      const t = token ?? undefined;
      await requestPauseProject(
        project.id,
        workstationId,
        reason || undefined,
        t,
      );
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to pause project");
    } finally {
      setLoading(false);
    }
  };

  const title = isDirectPause ? "Pause Project" : "Request Pause";
  const description = isDirectPause
    ? `This will immediately pause <strong>${project.name}</strong>.`
    : `Request to pause <strong>${project.name}</strong>. An admin or manager must approve before the project is paused.`;
  const buttonLabel = isDirectPause ? "Pause Project" : "Request Pause";

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.35)"
        zIndex={10000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={4}
        overflowY="auto"
        onClick={onClose}>
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW={{ base: "calc(100vw - 32px)", sm: "440px" }}
          w="100%"
          maxH="90vh"
          overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          my="auto">
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            {title}
          </Text>
          <Text
            fontSize="13px"
            color="#4A5565"
            mb={4}
            dangerouslySetInnerHTML={{ __html: description }}
          />

          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Reason (optional)
          </Text>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why should this project be paused?"
            fontSize="13px"
            borderColor="#E2E8F0"
            color="#111723"
            _focus={{ borderColor: "#3182CE" }}
            rows={3}
            mb={3}
          />

          {error && (
            <Text fontSize="12px" color="red.500" mb={3}>
              {error}
            </Text>
          )}

          <Flex gap={2} justifyContent="flex-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={loading}>
              Cancel
            </Button>
            <Button
              size="sm"
              bg={isDirectPause ? "#E07070" : "#E8A838"}
              color="white"
              _hover={{ bg: isDirectPause ? "#C55" : "#D09730" }}
              onClick={handleSubmit}
              disabled={loading}>
              {loading ? "Processing…" : buttonLabel}
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};
