import { Box, Flex, Text } from '@chakra-ui/react';
import { Link } from 'react-router-dom';
import { routerLinkBlockStyle } from '../../RouterLinkChakra';
import type { WorkstationListItem, DesignWorkstationListItem } from '../useWorkstationListScreen';
import radialIcon from '../../../assets/icons/radial.svg';
import chartIcon from '../../../assets/icons/chart.svg';
import checkIcon from '../../../assets/icons/tick.svg';

interface WorkstationMobileCardProps {
  workstation: WorkstationListItem;
}

export function WorkstationMobileCard({ workstation }: WorkstationMobileCardProps) {
  const isDesign = (workstation as DesignWorkstationListItem).isDesign === true;
  const name = workstation.name?.trim().toLowerCase();
  const isOmole = name === 'omole-finished-store';
  const isFulfillment = name === 'fulfillment';

  let statRows: { icon?: string; label: string; value: number }[];
  if (isOmole) {
    statRows = [{ label: 'In Progress', value: workstation.completed ?? 0 }];
  } else if (isFulfillment) {
    statRows = [
      { label: 'Pending Delivery', value: workstation.inProgress ?? 0 },
      { label: 'Delivered', value: workstation.completed ?? 0 },
    ];
  } else {
    statRows = [
      { icon: chartIcon, label: 'Incoming Job Orders', value: workstation.incoming ?? 0 },
      { icon: radialIcon, label: 'Active Job Orders', value: workstation.inProgress ?? 0 },
      { icon: checkIcon, label: 'Completed Job Orders', value: workstation.completed ?? 0 },
    ];
  }

  return (
    <Link to={`/workstation/${workstation.id}`} style={routerLinkBlockStyle}>
      <Box
        bg="white"
        border="1px solid #D2D9E4"
        borderRadius="12px"
        overflow="hidden"
        mb={3}
        _hover={{ borderColor: '#0C5696', boxShadow: '0 4px 12px rgba(12,86,150,0.12)' }}
        transition="all 0.15s">
        <Flex align="center" gap={2} px={4} py={3} bg="#F7F9FC">
          <Text
            fontSize="16px"
            fontWeight={600}
            color="#223E58"
            flex={1}
            overflow="hidden"
            textOverflow="ellipsis"
            whiteSpace="nowrap">
            {workstation.name}
          </Text>
          <Box
            px={2}
            py="2px"
            bg="#084278"
            color="white"
            fontSize="10px"
            fontWeight={600}
            borderRadius="6px"
            letterSpacing="1.6px"
            textTransform="uppercase"
            flexShrink={0}>
            {isDesign ? 'DSG' : 'PRD'}
          </Box>
        </Flex>

        <Box px={4} pt={2} pb={3}>
          {statRows.map((r, i) => (
            <Flex
              key={r.label}
              justify="space-between"
              align="center"
              py={2.5}
              borderBottom={
                i < statRows.length - 1 ? '1px solid rgba(214,234,245,0.5)' : 'none'
              }>
              <Flex align="center" gap={2}>
                {r.icon && <img src={r.icon} alt="" width="16" height="16" />}
                <Text fontSize="14px" color="#3C5470">
                  {r.label}
                </Text>
              </Flex>
              <Text fontSize="12px" fontWeight={500} color="#5E7490">
                {r.value}
              </Text>
            </Flex>
          ))}

          <Box mt={2} px={2} py={2} bg="#F7F9FC" borderRadius="6px">
            <Text fontSize="12px" color="#244455">
              Team Lead:{' '}
              <Box as="span" fontSize="14px" color="#5E7490">
                {workstation.teamLeadName || '—'}
              </Box>
            </Text>
          </Box>
        </Box>
      </Box>
    </Link>
  );
}
