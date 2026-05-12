import { Box, Grid, Text } from '@chakra-ui/react';
import { WorkstationCard } from './WorkstationCard';
import { DesignWorkstationCard } from './DesignWorkstationCard';
import { WorkstationCardSkeleton } from './WorkstationCardSkeleton';
import type { WorkstationListItem, DesignWorkstationListItem } from '../useWorkstationListScreen';
import type { WorkstationData } from '../../../store/workstationStore';

interface WorkstationGridProps {
  workstations: WorkstationListItem[];
  isLoading: boolean;
  gridTemplateColumns: string;
}

export function WorkstationGrid({ workstations, isLoading, gridTemplateColumns }: WorkstationGridProps) {
  if (isLoading) {
    return (
      <Grid mt={6} w="100%" templateColumns={gridTemplateColumns} gap={{ base: 4, md: 5 }} alignItems="stretch">
        {Array.from({ length: 6 }).map((_, i) => (
          <Box key={i} minW={0} h="100%">
            <WorkstationCardSkeleton />
          </Box>
        ))}
      </Grid>
    );
  }

  if (workstations.length === 0) {
    return (
      <Text color="#4A5565" mt={8}>
        No workstations found.
      </Text>
    );
  }

  return (
    <Grid mt={6} w="100%" templateColumns={gridTemplateColumns} gap={{ base: 4, md: 5 }} alignItems="stretch">
      {workstations.map((ws) => (
        <Box key={ws.id} minW={0} h="100%">
          {'isDesign' in ws && ws.isDesign ? (
            <DesignWorkstationCard workstation={ws as DesignWorkstationListItem} />
          ) : (
            <WorkstationCard workstation={ws as WorkstationData} />
          )}
        </Box>
      ))}
    </Grid>
  );
}
