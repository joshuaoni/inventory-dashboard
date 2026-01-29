import { useState } from 'react';
import { Box, Button, Flex, Text } from '@chakra-ui/react';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import { usePersonnelStore } from '../../store/personnelStore';

export const UpdateRolePopup = () => {
  const {
    closeUpdateRolePopup,
    selectedPersonnelForUpdateRole,
    openSuccessPopup,
  } = usePersonnelStore();
  const [selectedRole, setSelectedRole] = useState<string>(
    selectedPersonnelForUpdateRole?.role || ''
  );

  const handleUpdate = async () => {
    try {
      console.log(
        'Updating role for personnel:',
        selectedPersonnelForUpdateRole
      );
      console.log('New role:', selectedRole);
      // TODO: Implement update role API call
      // For now, just show success
      closeUpdateRolePopup();
      // Show success popup
      openSuccessPopup('Role updated successfully');
    } catch (error) {
      console.error('Failed to update role:', error);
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
      onClick={handleBackdropClick}
    >
      <Box
        bg="white"
        color="#111723"
        borderRadius="16px"
        border="1px solid #D1D5DC"
        w="400px"
        p={6}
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
            disabled={!selectedRole}
            opacity={selectedRole ? 1 : 0.5}
            cursor={selectedRole ? 'pointer' : 'not-allowed'}
          >
            Update
          </Button>
        </Flex>
      </Box>
    </Box>
  );
};
