import { Box, Button, Flex, Image, Text } from "@chakra-ui/react";
import { useState } from "react";
import pause from "../../assets/icons/pause.png";

interface ConfirmPauseProjectProps {
  projectName?: string;
  onConfirm: () => Promise<void> | void;
  onCancel: () => void;
}

export function ConfirmPauseProject({
  onConfirm,
  onCancel,
}: ConfirmPauseProjectProps) {
  const [isPausing, setIsPausing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setError(null);
    setIsPausing(true);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to pause project");
    } finally {
      setIsPausing(false);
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
          <Image src={pause} alt="Pause" boxSize="100px" />

          {/* Text */}
          <Box textAlign="center">
            <Text
              fontSize="22px"
              fontWeight={500}
              color="#A6720E"
              letterSpacing="-0.05em"
              lineHeight="28px"
              mb="3px">
              Pause Project
            </Text>
            <Text fontSize="16px" color="#5E7490" letterSpacing="-0.04em">
              Are you sure you want to pause this project?
            </Text>
            {error && (
              <Text color="red.500" fontSize="sm" mt={2}>
                {error}
              </Text>
            )}
          </Box>

          {/* Buttons */}
          <Flex gap={3} w="100%">
            <Button
              flex={1}
              bg="transparent"
              border="1px solid #8C9BB0"
              borderRadius="9px"
              color="#102A3C"
              fontSize="16px"
              fontWeight={500}
              py="10px"
              h="auto"
              _hover={{ bg: "#F8F8F8" }}
              onClick={onCancel}
              disabled={isPausing}>
              Cancel
            </Button>
            <Button
              flex={1}
              bg="#E4A614"
              border="none"
              borderRadius="8px"
              color="white"
              fontSize="16px"
              fontWeight={500}
              h="45px"
              _hover={{ bg: "#C98E0F" }}
              onClick={handleConfirm}
              loading={isPausing}
              loadingText="Pausing..."
              disabled={isPausing}>
              Pause
            </Button>
          </Flex>
        </Flex>
      </Box>
    </Box>
  );
}
