import { useState } from 'react';
import { Box, Text, Collapsible, Flex } from '@chakra-ui/react';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';

export interface EditProjectQuantitySection {
  id: string;
  name: string;
  /** Incoming quantity at this station (shown in "Incoming quantity" field) */
  incomingQuantity: number | string;
}

export interface EditProjectQuantityValues {
  sectionId: string;
  newQuantity: string;
}

interface EditProjectQuantityPopupProps {
  sections: EditProjectQuantitySection[];
  onUpdate: (values: EditProjectQuantityValues[]) => void;
  onClose?: () => void;
  isUpdating?: boolean;
}

export const EditProjectQuantityPopup = ({
  sections,
  onUpdate,
  isUpdating = false,
}: EditProjectQuantityPopupProps) => {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(sections.map((s) => [s.id, '']))
  );

  const handleNewQuantityChange = (sectionId: string, value: string) => {
    setValues((prev) => ({ ...prev, [sectionId]: value }));
  };

  const handleSubmit = () => {
    const payload: EditProjectQuantityValues[] = sections.map((s) => ({
      sectionId: s.id,
      newQuantity: values[s.id] ?? '',
    }));
    onUpdate(payload);
  };

  return (
    <Box
      bg="white"
      border="1px solid #D1D5DC"
      borderRadius="16px"
      p={6}
      maxW="100%"
      w="full"
      display="flex"
      flexDir="column"
      gap={6}
    >
      <Box>
        <Text
          color="#111723"
          fontSize="22px"
          fontWeight={500}
          letterSpacing="-0.02em"
          // lineHeight="28px"
        >
          Edit Project Quantity
        </Text>
        <Text color="#4A5565" fontSize="16px" letterSpacing="-0.01em">
          Follow the steps to edit project quantity
        </Text>
      </Box>

      <Box flex="1" overflowY="auto" display="flex" flexDir="column" gap={1}>
        {sections.map((section) => (
          <Collapsible.Root
            key={section.id}
            borderBottom="0.5px solid #D1D5DC"
            boxShadow="0px 1px 2px 0px rgba(228,229,231,0.24)"
            defaultOpen={sections.indexOf(section) === 0}
          >
            <Collapsible.Trigger
              cursor="pointer"
              py="18px"
              pr={3}
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              w="100%"
              textAlign="left"
              bg="transparent"
              border="none"
              _hover={{ bg: 'rgba(0,0,0,0.02)' }}
            >
              <Text color="#20252C" fontSize="14px" letterSpacing="-0.01em">
                {section.name}
              </Text>
              <Collapsible.Indicator />
            </Collapsible.Trigger>
            <Collapsible.Content px={5}>
              <Box
                w="100%"
                py="18px"
                pr={3}
                display="flex"
                flexDir="column"
                gap="10px"
              >
                <Flex gap="22px" w="full" flexWrap="wrap">
                  <Box flex="1" minW="140px">
                    <Text
                      color="#2C3747"
                      fontSize="12px"
                      letterSpacing="-0.01em"
                      lineHeight="20px"
                      opacity={0.5}
                    >
                      Incoming quantity
                    </Text>
                    <Meta4ERPInputField
                      value={
                        section.incomingQuantity !== undefined &&
                        section.incomingQuantity !== null
                          ? String(section.incomingQuantity)
                          : '—'
                      }
                      disabled
                      placeholder="—"
                    />
                  </Box>
                  <Box flex="1" minW="140px">
                    <Text
                      color="#2C3747"
                      fontSize="12px"
                      letterSpacing="-0.01em"
                      lineHeight="20px"
                    >
                      New quantity
                    </Text>
                    <Meta4ERPInputField
                      type="number"
                      placeholder="Enter Quantity"
                      value={values[section.id] ?? ''}
                      onChange={(e) =>
                        handleNewQuantityChange(section.id, e.target.value)
                      }
                    />
                  </Box>
                </Flex>
              </Box>
            </Collapsible.Content>
          </Collapsible.Root>
        ))}
      </Box>

      <Meta4ERPButton w="full" onClick={handleSubmit} loading={isUpdating}>
        Update Quantities
      </Meta4ERPButton>
    </Box>
  );
};
