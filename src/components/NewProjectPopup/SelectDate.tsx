import { useEffect, useMemo, useState } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import { usePersonnelStore } from '../../store/personnelStore';
import { useAuthStore } from '../../store/authStore';

export interface SelectedWorkstation {
  id: string;
  name: string;
}

interface SelectDateProps {
  selectedWorkstations: SelectedWorkstation[];
  /** Controlled: workstation id -> assigned staff (user) id. Required for each workstation. */
  assignedStaff: Record<string, string>;
  onAssignedStaffChange: (assignedStaff: Record<string, string>) => void;
}

export const SelectDate = ({
  selectedWorkstations,
  assignedStaff,
  onAssignedStaffChange,
}: SelectDateProps) => {
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const { personnels, fetchPersonnels } = usePersonnelStore();
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (token && personnels.length === 0) {
      void fetchPersonnels(token);
    }
  }, [fetchPersonnels, token, personnels.length]);

  const personnelOptions = useMemo(
    () =>
      personnels.map((p) => ({
        label: p.name,
        value: p.id,
      })),
    [personnels]
  );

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
        <Box key={ws.id} borderBottom="1px solid #D1D5DC" my={3}>
          <Flex
            cursor="pointer"
            py={3}
            alignItems="center"
            justifyContent="space-between"
            w="100%"
            textAlign="left"
            bg="transparent"
            _hover={{ bg: 'rgba(0,0,0,0.02)' }}
            onClick={() =>
              setOpen((prev) => ({
                ...prev,
                [ws.id]: !prev[ws.id],
              }))
            }
          >
            <Text color="#20252C" fontSize="14px">
              {ws.name}
            </Text>
            <Text fontSize="12px" color="#2C3747">
              {open[ws.id] ? '−' : '+'}
            </Text>
          </Flex>
          {open[ws.id] && (
            <Box pt={3} pb={4} px={2}>
              {/* Per-workstation start/end date not yet supported by backend — disabled until supported */}
              <Flex gap={4} flexWrap="wrap" mb={4}>
                <Box flex="1" minW="140px" opacity={0.6}>
                  <Text fontSize="12px" color="#2C3747" mb={1}>
                    Select Start Date
                  </Text>
                  <Meta4ERPInputField
                    type="date"
                    value=""
                    onChange={() => {}}
                    disabled
                  />
                </Box>
                <Box flex="1" minW="140px" opacity={0.6}>
                  <Text fontSize="12px" color="#2C3747" mb={1}>
                    Select End Date
                  </Text>
                  <Meta4ERPInputField
                    type="date"
                    value=""
                    onChange={() => {}}
                    disabled
                  />
                </Box>
              </Flex>
              <Text fontSize="11px" color="#718096" mb={3}>
                Start and end date per workstation will be available when supported by the backend.
              </Text>

              <Box mt={4}>
                <Meta4ERPSelect
                  label="Assigned Staff"
                  placeholder="Select one"
                  options={personnelOptions}
                  value={assignedStaff[ws.id] ?? ''}
                  onChange={(v) =>
                    onAssignedStaffChange({
                      ...assignedStaff,
                      [ws.id]: Array.isArray(v) ? String(v[0] ?? '') : String(v ?? ''),
                    })
                  }
                />
                <Text fontSize="11px" color="#718096" mt={1}>
                  Required. Assigns this staff to the workstation.
                </Text>
              </Box>
            </Box>
          )}
        </Box>
      ))}
    </Box>
  );
};
