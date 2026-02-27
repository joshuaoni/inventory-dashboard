import { useState } from 'react';
import { Box, Flex, Text, Collapsible } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';

export interface SelectedWorkstation {
  id: string;
  name: string;
}

interface SelectDateProps {
  selectedWorkstations: SelectedWorkstation[];
}

export const SelectDate = ({ selectedWorkstations }: SelectDateProps) => {
  const [dates, setDates] = useState<
    Record<string, { start: string; end: string }>
  >({});

  const handleDateChange = (
    wsId: string,
    field: 'start' | 'end',
    value: string
  ) => {
    setDates((prev) => ({
      ...prev,
      [wsId]: {
        ...prev[wsId],
        [field]: value,
      },
    }));
  };

  if (selectedWorkstations.length === 0) {
    return (
      <Text color="#4A5565" fontSize="14px">
        No workstations selected. Go back to Step 2 and select at least one
        workstation.
      </Text>
    );
  }

  return (
    <Box>
      <Text fontWeight={600} fontSize="16px" color="#111723" mb={3}>
        Workflow Timeline
      </Text>

      {selectedWorkstations.map((ws) => (
        <Collapsible.Root key={ws.id} borderBottom="1px solid #D1D5DC" my={3}>
          <Collapsible.Trigger
            cursor="pointer"
            py={3}
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            w="100%"
            textAlign="left"
            bg="transparent"
            border="none"
            _hover={{ bg: 'rgba(0,0,0,0.02)' }}
          >
            <Text color="#20252C" fontSize="14px">
              {ws.name}
            </Text>
            <Collapsible.Indicator />
          </Collapsible.Trigger>
          <Collapsible.Content>
            <Box pt={3} pb={4} px={2}>
              <Flex gap={4} flexWrap="wrap">
                <Box flex="1" minW="140px">
                  <Text fontSize="12px" color="#2C3747" mb={1}>
                    Select Start Date
                  </Text>
                  <Meta4ERPInputField
                    type="date"
                    value={dates[ws.id]?.start ?? ''}
                    onChange={(e) =>
                      handleDateChange(ws.id, 'start', e.target.value)
                    }
                  />
                </Box>
                <Box flex="1" minW="140px">
                  <Text fontSize="12px" color="#2C3747" mb={1}>
                    Select End Date
                  </Text>
                  <Meta4ERPInputField
                    type="date"
                    value={dates[ws.id]?.end ?? ''}
                    onChange={(e) =>
                      handleDateChange(ws.id, 'end', e.target.value)
                    }
                  />
                </Box>
              </Flex>

              <Box mt={4}>
                <Meta4ERPSelect
                  label="Asigned Staff"
                  placeholder="Select one"
                  options={[]}
                  value=""
                  onChange={() => {}}
                />
              </Box>
            </Box>
          </Collapsible.Content>
        </Collapsible.Root>
      ))}
    </Box>
  );
};
