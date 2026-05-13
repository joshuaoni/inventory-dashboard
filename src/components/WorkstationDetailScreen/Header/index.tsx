import { Box, Flex, Text } from '@chakra-ui/react';
import { BreadCrumb } from '../../ui/Breadcrumb';
import type { WorkstationData } from '../../../store/workstationStore';

interface WorkstationDetailHeaderProps {
  workstation: WorkstationData;
  isDesignWorkstation: boolean;
  isStaffUser: boolean;
}

export function WorkstationDetailHeader({
  workstation,
  isDesignWorkstation,
  isStaffUser,
}: WorkstationDetailHeaderProps) {
  return (
    <>
      <BreadCrumb
        segments={[
          { label: 'Workstations', href: '/workstations' },
          { label: workstation.name },
        ]}
      />
      <Flex
        px={{ base: 4, md: 5 }}
        pt={4}
        pb={3}
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={3}>
        <Box>
          <Flex alignItems="center" gap={2}>
            <Text fontSize="18px" fontWeight={600} color="#111723">
              {workstation.name}
            </Text>
            {isDesignWorkstation && (
              <Box
                as="span"
                px={2}
                py={0.5}
                fontSize="xs"
                fontWeight={600}
                borderRadius="full"
                bg="#E9EEF9"
                color="#4A5565">
                DSG
              </Box>
            )}
          </Flex>
          {isDesignWorkstation && isStaffUser && (
            <Text fontSize="13px" color="#4A5565" mt={1}>
              Projects assigned to you at this station (or unassigned)
            </Text>
          )}
        </Box>
      </Flex>
    </>
  );
}
