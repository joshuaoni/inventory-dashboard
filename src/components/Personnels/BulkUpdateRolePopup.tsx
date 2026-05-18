import { useState } from "react";
import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { usePersonnelStore } from "../../store/personnelStore";
import { useAuthStore } from "../../store/authStore";

export const BulkUpdateRolePopup = () => {
  const {
    isBulkUpdateRolePopupOpen,
    bulkUpdateRolePersonnelIds,
    closeBulkUpdateRolePopup,
    bulkUpdateRoles,
    openSuccessPopup,
    fetchPersonnels,
    personnels,
  } = usePersonnelStore();
  const token = useAuthStore((s) => s.token);
  const [selectedRole, setSelectedRole] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isBulkUpdateRolePopupOpen || bulkUpdateRolePersonnelIds.length === 0)
    return null;

  const count = bulkUpdateRolePersonnelIds.length;

  const handleUpdate = async () => {
    if (!selectedRole || !token) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await bulkUpdateRoles(bulkUpdateRolePersonnelIds, selectedRole, token);
      closeBulkUpdateRolePopup();
      openSuccessPopup("Roles updated successfully");
      await fetchPersonnels(token, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update roles");
    } finally {
      setIsSubmitting(false);
    }
  };

  const roleOptions = [
    { label: "Admin", value: "ADMIN" },
    { label: "Manager", value: "MANAGER" },
    { label: "Staff", value: "STAFF" },
  ];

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
      onClick={closeBulkUpdateRolePopup}>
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
            Update Role
          </Text>
          <Text color="#4A5565" fontSize="14px">
            Apply a new role to{" "}
            <Text as="span" fontWeight={600}>
              {count} {count === 1 ? "person" : "people"}
            </Text>
          </Text>
        </Box>

        <Flex flexWrap="wrap" gap={2} mb={6}>
          {bulkUpdateRolePersonnelIds.map((id) => {
            const person = personnels.find((p) => p.id === id);
            if (!person) return null;
            return (
              <Box
                key={id}
                bg="#EDF4FF"
                px={2}
                py={1}
                borderRadius="8px">
                <Text fontSize="13px" color="#223E58" fontWeight={500}>
                  {person.name}
                </Text>
              </Box>
            );
          })}
        </Flex>

        <Box mb={6}>
          <Meta4ERPSelect
            label="Select Role"
            options={roleOptions}
            placeholder="Select Role"
            value={selectedRole}
            onChange={(value) => setSelectedRole(value as string)}
          />
        </Box>

        {error && (
          <Text color="red.500" fontSize="sm" mb={3}>
            {error}
          </Text>
        )}

        <Flex gap={3} w="100%">
          <Button
            flex={1}
            border="1px solid #111723"
            bg="#111723"
            color="#fff"
            borderRadius="10px"
            py={3}
            _hover={{ bg: "#0A0E14" }}
            onClick={handleUpdate}
            disabled={!selectedRole || isSubmitting}
            opacity={selectedRole && !isSubmitting ? 1 : 0.5}
            cursor={selectedRole && !isSubmitting ? "pointer" : "not-allowed"}>
            {isSubmitting ? "Updating..." : "Submit"}
          </Button>
        </Flex>
      </Box>
    </Box>
  );
};
