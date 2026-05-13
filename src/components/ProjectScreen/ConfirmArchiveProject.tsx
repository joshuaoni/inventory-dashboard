import { Box, Button, Flex, Image, Text } from "@chakra-ui/react";
import { useState } from "react";
import archiveProject from "../../assets/icons/archive-02.png";

interface ConfirmArchiveProjectProps {
  projectName?: string;
  onConfirm: () => Promise<void> | void;
  onCancel: () => void;
}

export function ConfirmArchiveProject({
  onConfirm,
  onCancel,
}: ConfirmArchiveProjectProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setError(null);
    setIsLoading(true);
    try {
      await onConfirm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to archive project",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onCancel();
  };

  return (
    <Box
      position="fixed"
      inset={0}
      bg="rgba(0,0,0,0.5)"
      zIndex={1000}
      display="flex"
      justifyContent="center"
      alignItems="center"
      p={4}
      overflowY="auto"
      onClick={handleBackdropClick}>
      <Box
        bg="white"
        borderRadius="16px"
        border="1px solid #D1D5DC"
        w="100%"
        maxW={{ base: "calc(100vw - 32px)", sm: "460px" }}
        maxH="90vh"
        overflowY="auto"
        px={6}
        py="37px"
        my="auto"
        boxShadow="0px 3px 7px rgba(0,0,0,0.10), 0px 12px 12px rgba(0,0,0,0.09), 0px 28px 17px rgba(0,0,0,0.05), 0px 50px 20px rgba(0,0,0,0.01)"
        onClick={(e) => e.stopPropagation()}>
        <Flex direction="column" alignItems="center" gap={6}>
          {/* Placeholder icon */}
          <Box
            w="113px"
            h="113px"
            display="flex"
            alignItems="center"
            justifyContent="center"
            color="#102A3C">
            <Image
              src={archiveProject}
              alt="Archive Project"
              boxSize={"100px"}
            />
          </Box>

          <Box textAlign="center">
            <Text
              fontSize="22px"
              fontWeight={500}
              color="#102A3C"
              letterSpacing="-0.055em"
              lineHeight="28px"
              mb="3px">
              Archive this project?
            </Text>
            <Text fontSize="16px" color="#5E7490" lineHeight="1.45">
              The project will be hidden from your active workspace.
            </Text>
            {error && (
              <Text color="red.500" fontSize="sm" mt={2}>
                {error}
              </Text>
            )}
          </Box>

          <Flex gap={4} w="100%" h="45px">
            <Button
              flex={1}
              bg="transparent"
              border="1px solid #5E7490"
              borderRadius="8px"
              color="#5E7490"
              fontSize="16px"
              fontWeight={500}
              letterSpacing="-0.04em"
              h="full"
              _hover={{ bg: "#F8F8F8" }}
              onClick={onCancel}
              disabled={isLoading}>
              Cancel
            </Button>
            <Button
              flex={1}
              bg="#111723"
              border="none"
              borderRadius="8px"
              color="white"
              fontSize="16px"
              fontWeight={500}
              letterSpacing="-0.04em"
              h="full"
              _hover={{ bg: "#1E2A3B" }}
              onClick={handleConfirm}
              loading={isLoading}
              loadingText="Archiving..."
              disabled={isLoading}>
              Archive
            </Button>
          </Flex>
        </Flex>
      </Box>
    </Box>
  );
}
