import { Box } from '@chakra-ui/react';
import {
  EditProjectQuantityPopup,
  type EditProjectQuantitySection,
  type EditProjectQuantityValues,
} from '../NewProjectPopup/EditProjectQuantityPopup';

export interface EditProjectQuantityModalProps {
  isOpen: boolean;
  onClose: () => void;
  sections: EditProjectQuantitySection[];
  onUpdate: (values: EditProjectQuantityValues[]) => void | Promise<void>;
  isUpdating: boolean;
}

export function EditProjectQuantityModal({
  isOpen,
  onClose,
  sections,
  onUpdate,
  isUpdating,
}: EditProjectQuantityModalProps) {
  if (!isOpen) return null;

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="rgba(0,0,0,0.4)"
      zIndex={1500}
      display="flex"
      alignItems="center"
      justifyContent="center"
      p={4}
      overflowY="auto"
      onClick={onClose}
    >
      <Box
        maxW={{ base: '100%', sm: '520px' }}
        w="100%"
        maxH="90vh"
        overflowY="auto"
        my="auto"
        onClick={(e) => e.stopPropagation()}
      >
        <EditProjectQuantityPopup
          sections={sections}
          onUpdate={onUpdate}
          onClose={onClose}
          isUpdating={isUpdating}
        />
      </Box>
    </Box>
  );
}
