import { Box, Text } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';

export interface SelectedWorkstation {
  id: string;
  name: string;
}

interface WorkstationTimelineStepProps {
  selectedWorkstations: SelectedWorkstation[];
  workstationDates: Record<string, { startDate: string; endDate: string }>;
  onWorkstationDatesChange: (
    dates: Record<string, { startDate: string; endDate: string }>
  ) => void;
  projectStartDate: string;
  projectEndDate: string;
}

/**
 * Step after selecting workstations: assign start date and due date for each selected workstation.
 * Shown as its own screen so the user can focus on timeline only.
 */
export const WorkstationTimelineStep = ({
  selectedWorkstations,
  workstationDates,
  onWorkstationDatesChange,
  projectStartDate,
  projectEndDate,
}: WorkstationTimelineStepProps) => {
  if (selectedWorkstations.length === 0) {
    return (
      <Text color="#4A5565" fontSize="14px">
        No workstations selected. Go back and select at least one workstation.
      </Text>
    );
  }

  return (
    <Box>
      <Text fontWeight={600} fontSize="16px" color="#111723" mb={2}>
        Workstation timeline
      </Text>
      <Text fontSize="13px" color="#4A5565" mb={4}>
        Set start date and due date for each workstation. Dates must be within the project range ({projectStartDate || '—'} to {projectEndDate || '—'}).
      </Text>

      {selectedWorkstations.map((ws) => (
        <Box
          key={ws.id}
          border="1px solid #E2E8F0"
          borderRadius="8px"
          p={4}
          mb={3}
          bg="gray.50"
        >
          <Text fontSize="14px" fontWeight={500} color="#111723" mb={3}>
            {ws.name}
          </Text>
          <Box display="grid" gridTemplateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={4}>
            <Box>
              <Text fontSize="12px" color="#4A5565" mb={1}>
                Start date
              </Text>
              <Meta4ERPInputField
                type="date"
                value={workstationDates[ws.id]?.startDate ?? ''}
                min={projectStartDate || undefined}
                max={projectEndDate || undefined}
                onChange={(e) =>
                  onWorkstationDatesChange({
                    ...workstationDates,
                    [ws.id]: {
                      startDate: e.target.value,
                      endDate: workstationDates[ws.id]?.endDate ?? '',
                    },
                  })
                }
              />
            </Box>
            <Box>
              <Text fontSize="12px" color="#4A5565" mb={1}>
                Due date
              </Text>
              <Meta4ERPInputField
                type="date"
                value={workstationDates[ws.id]?.endDate ?? ''}
                min={
                  (() => {
                    const wsStart = workstationDates[ws.id]?.startDate;
                    if (!projectStartDate && !wsStart) return undefined;
                    if (!wsStart) return projectStartDate || undefined;
                    if (!projectStartDate) return wsStart;
                    return wsStart > projectStartDate ? wsStart : projectStartDate;
                  })()
                }
                max={projectEndDate || undefined}
                onChange={(e) =>
                  onWorkstationDatesChange({
                    ...workstationDates,
                    [ws.id]: {
                      startDate: workstationDates[ws.id]?.startDate ?? '',
                      endDate: e.target.value,
                    },
                  })
                }
              />
            </Box>
          </Box>
        </Box>
      ))}
    </Box>
  );
};
