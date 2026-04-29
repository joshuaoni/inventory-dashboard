import { useState } from "react";
import { Box, Button, Flex, Image, Text } from "@chakra-ui/react";
import trashIcon from "../../assets/icons/trash.svg";
import { usePersonnelStore } from "../../store/personnelStore";
import { useAuthStore } from "../../store/authStore";

export const BulkDeletePopup = () => {
  const token = useAuthStore((s) => s.token);
  const {
    isBulkDeletePopupOpen,
    bulkDeletePersonnelIds,
    closeBulkDeletePopup,
    bulkDeletePersonnels,
    openSuccessPopup,
  } = usePersonnelStore();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isBulkDeletePopupOpen || bulkDeletePersonnelIds.length === 0) return null;

  const count = bulkDeletePersonnelIds.length;

  const handleDelete = async () => {
    setError(null);
    setIsDeleting(true);
    try {
      await bulkDeletePersonnels(bulkDeletePersonnelIds, token ?? undefined);
      closeBulkDeletePopup();
      openSuccessPopup(
        "Personnel deleted",
        `${count} ${count === 1 ? "person has" : "people have"} been removed.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete personnel");
    } finally {
      setIsDeleting(false);
    }
  };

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
      onClick={closeBulkDeletePopup}>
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
        <Flex direction="column" alignItems="center" gap={4}>
          <Image src={trashIcon} alt="trash" w={12} h={12} />
          <Box textAlign="center">
            <Text fontSize="22px" fontWeight={500} mb={2}>
              Delete Personnel
            </Text>
            <Text color="#4A5565" fontSize="14px">
              Are you sure you want to delete{" "}
              <Text as="span" fontWeight={600}>
                {count} {count === 1 ? "person" : "people"}
              </Text>
              ? This action cannot be undone.
            </Text>
            {error && (
              <Text color="red.500" fontSize="sm" mt={2}>
                {error}
              </Text>
            )}
          </Box>
          <Flex gap={3} w="100%" mt={2}>
            <Button
              flex={1}
              color="#111723"
              border="1px solid #111723"
              borderRadius="10px"
              py={3}
              bg="transparent"
              _hover={{ bg: "#F8F8F8" }}
              onClick={closeBulkDeletePopup}
              disabled={isDeleting}>
              Cancel
            </Button>
            <Button
              flex={1}
              border="1px solid #D50B0B"
              bg="#D50B0B"
              color="#fff"
              borderRadius="10px"
              py={3}
              _hover={{ bg: "#B30909" }}
              onClick={handleDelete}
              loading={isDeleting}
              loadingText="Deleting..."
              disabled={isDeleting}>
              Delete
            </Button>
          </Flex>
        </Flex>
      </Box>
    </Box>
  );
};
