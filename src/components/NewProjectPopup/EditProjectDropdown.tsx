import { Box, Flex, Text } from '@chakra-ui/react';

interface EditProjectDropdownProps {
  onEditDetails: () => void;
}

export const EditProjectDropdown = ({
  onEditDetails,
}: EditProjectDropdownProps) => {
  return (
    <Box position="relative" display="inline-block">
      <Flex
        as="button"
        gap={2}
        alignItems="center"
        justifyContent="center"
        px={6}
        py={3}
        borderRadius="8px"
        bg="#111723"
        color="#D6EAF5"
        fontSize="16px"
        fontWeight={500}
        letterSpacing="-0.01em"
        cursor="pointer"
        border="none"
        _hover={{ opacity: 0.9 }}
        onClick={onEditDetails}
      >
        <Text as="span">Edit Project</Text>
      </Flex>
    </Box>
  );
};
