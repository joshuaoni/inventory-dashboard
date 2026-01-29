import { Box, Button, Flex, Image, Text } from '@chakra-ui/react';
import trashIcon from '../../assets/icons/trash.svg';
import { usePersonnelStore } from '../../store/personnelStore';

export const DeletePopup = () => {
  const { closeDeletePopup, selectedPersonnelForDelete } = usePersonnelStore();

  const handleDelete = () => {
    console.log('Deleting personnel:', selectedPersonnelForDelete);
    // TODO: Implement delete API call
    closeDeletePopup();
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      closeDeletePopup();
    }
  };

  if (!selectedPersonnelForDelete) return null;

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
        <Flex direction="column" alignItems="center" gap={4}>
          <Image src={trashIcon} alt="trash" w={12} h={12} />
          <Box textAlign="center">
            <Text fontSize="22px" fontWeight={500} mb={2}>
              Delete Personnel
            </Text>
            <Text color="#4A5565" fontSize="14px">
              Are you sure you want to delete{' '}
              <Text as="span" fontWeight={600}>
                {selectedPersonnelForDelete.name}
              </Text>
              ? This action cannot be undone.
            </Text>
          </Box>
          <Flex gap={3} w="100%" mt={2}>
            <Button
              flex={1}
              color="#111723"
              border="1px solid #111723"
              borderRadius="10px"
              py={3}
              bg="transparent"
              _hover={{ bg: '#F8F8F8' }}
              onClick={closeDeletePopup}
            >
              Cancel
            </Button>
            <Button
              flex={1}
              border="1px solid #D50B0B"
              bg="#D50B0B"
              color="#fff"
              borderRadius="10px"
              py={3}
              _hover={{ bg: '#B30909' }}
              onClick={handleDelete}
            >
              Delete
            </Button>
          </Flex>
        </Flex>
      </Box>
    </Box>
  );
};
