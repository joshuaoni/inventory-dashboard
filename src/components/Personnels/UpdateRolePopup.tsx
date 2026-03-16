import { useState } from 'react';
import { Box, Button, Flex, Text } from '@chakra-ui/react';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import { usePersonnelStore } from '../../store/personnelStore';
import { useAuthStore } from '../../store/authStore';
import { updateUserRole } from '../../api/personnel';

export const UpdateRolePopup = () => {
  const {
    closeUpdateRolePopup,
    selectedPersonnelForUpdateRole,
    openSuccessPopup,
    fetchPersonnels,
  } = usePersonnelStore();
  const token = useAuthStore((s) => s.token);
  const [selectedRole, setSelectedRole] = useState<string>(
    selectedPersonnelForUpdateRole?.role || ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpdate = async () => {
    if (!selectedPersonnelForUpdateRole || !selectedRole || !token) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await updateUserRole(
        selectedPersonnelForUpdateRole.id,
        selectedRole as 'STAFF' | 'MANAGER' | 'ADMIN',
        token
      );
      closeUpdateRolePopup();
      openSuccessPopup('Role updated successfully');
      await fetchPersonnels(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update role');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      closeUpdateRolePopup();
    }
  };

  if (!selectedPersonnelForUpdateRole) return null;

  const roleOptions = [
    { label: 'ADMIN', value: 'ADMIN' },
    { label: 'STAFF', value: 'STAFF' },
    { label: 'MANAGER', value: 'MANAGER' },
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
      onClick={handleBackdropClick}
    >
      <Box
        bg="white"
        color="#111723"
        borderRadius="16px"
        border="1px solid #D1D5DC"
        w="100%"
        maxW={{ base: 'calc(100vw - 32px)', sm: '400px' }}
        maxH="90vh"
        overflowY="auto"
        p={6}
        my="auto"
        onClick={(e) => e.stopPropagation()}
      >
        <Box mb={6}>
          <Text fontSize="22px" fontWeight={500} mb={2}>
            Update Role
          </Text>
          <Text color="#4A5565" fontSize="14px">
            Update the role for{' '}
            <Text as="span" fontWeight={600}>
              {selectedPersonnelForUpdateRole.name}
            </Text>
          </Text>
        </Box>

        <Box mb={6}>
          <Meta4ERPSelect
            label="Role"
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
            color="#111723"
            border="1px solid #111723"
            borderRadius="10px"
            py={3}
            bg="transparent"
            _hover={{ bg: '#F8F8F8' }}
            onClick={closeUpdateRolePopup}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            flex={1}
            border="1px solid #111723"
            bg="#111723"
            color="#fff"
            borderRadius="10px"
            py={3}
            _hover={{ bg: '#0A0E14' }}
            onClick={handleUpdate}
            disabled={!selectedRole || isSubmitting}
            opacity={selectedRole && !isSubmitting ? 1 : 0.5}
            cursor={selectedRole && !isSubmitting ? 'pointer' : 'not-allowed'}
          >
            {isSubmitting ? 'Updating...' : 'Update'}
          </Button>
        </Flex>
      </Box>
    </Box>
  );
};
