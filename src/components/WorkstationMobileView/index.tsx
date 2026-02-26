import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import { IncomingBox } from './IncomingBox';
import { InProgressBox } from './InProgressBox';
import { TransferredBox } from './TransferredBox';
import type { Project } from '../../store/projectStore';
import type { TransferApiResponse } from '../../api/transfers';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import searchIcon from '../../assets/icons/search.svg';

const TABS = ['Incoming', 'In Progress', 'Paused', 'Transferred'] as const;
type TabKey = (typeof TABS)[number];

interface WorkstationMobileViewProps {
  incomingProjects: Project[];
  inProgressProjects: Project[];
  pausedProjects: Project[];
  transferredProjects: Project[];
  workstationId?: string;
  incomingTransfers?: TransferApiResponse[];
}

export const WorkstationMobileView = ({
  incomingProjects,
  inProgressProjects,
  pausedProjects,
  transferredProjects,
  workstationId,
  incomingTransfers,
}: WorkstationMobileViewProps) => {
  const [activeTab, setActiveTab] = useState<TabKey>('Incoming');
  const [search, setSearch] = useState('');
   const [isTabLoading, setIsTabLoading] = useState(false);

  // Simulate a short loading state when switching tabs for better feedback
  useEffect(() => {
    if (!isTabLoading) return;
    const timer = setTimeout(() => {
      setIsTabLoading(false);
    }, 200);
    return () => clearTimeout(timer);
  }, [isTabLoading]);

  const filteredIncoming = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return incomingProjects;
    return incomingProjects.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return (
        name.includes(term) ||
        idTag.includes(term)
      );
    });
  }, [incomingProjects, search]);

  const filteredInProgress = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return inProgressProjects;
    return inProgressProjects.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return (
        name.includes(term) ||
        idTag.includes(term)
      );
    });
  }, [inProgressProjects, search]);

  const filteredPaused = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return pausedProjects;
    return pausedProjects.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return (
        name.includes(term) ||
        idTag.includes(term)
      );
    });
  }, [pausedProjects, search]);

  const filteredTransferred = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return transferredProjects;
    return transferredProjects.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return (
        name.includes(term) ||
        idTag.includes(term)
      );
    });
  }, [transferredProjects, search]);

  const renderTabContent = () => {
    if (activeTab === 'Incoming') {
      return filteredIncoming.map((p) => (
        <IncomingBox
          key={p.id}
          project={p}
          workstationId={workstationId}
          incomingTransfers={incomingTransfers}
        />
      ));
    }
    if (activeTab === 'In Progress') {
      return filteredInProgress.map((p) => (
        <InProgressBox key={p.id} project={p} workstationId={workstationId} />
      ));
    }
    if (activeTab === 'Paused') {
      return filteredPaused.map((p) => (
        <InProgressBox key={p.id} project={p} workstationId={workstationId} />
      ));
    }
    return filteredTransferred.map((p) => (
      <TransferredBox key={p.id} project={p} />
    ));
  };

  return (
    <Box>
      <Box mb={4}>
        <Meta4ERPInputField
          icon={searchIcon}
          placeholder="Search projects"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          width="100%"
        />
      </Box>

      <Flex
        bg="white"
        mb={4}
        borderBottom="1px solid #D1D5DC"
      >
        {TABS.map((tab) => {
          const isActive = tab === activeTab;
          return (
            <Box
              key={tab}
              flex={1}
              py={2}
              textAlign="center"
              cursor="pointer"
              borderBottom={isActive ? '2px solid #1447E6' : '2px solid transparent'}
              onClick={() => {
                setActiveTab(tab);
                setIsTabLoading(true);
              }}
            >
              <Text
                fontSize="14px"
                fontWeight={isActive ? 600 : 400}
                color={isActive ? '#111723' : '#4A5565'}
              >
                {tab}
              </Text>
            </Box>
          );
        })}
      </Flex>

      <Box mt={1}>
        {isTabLoading ? (
          <Box py={6} display="flex" alignItems="center" justifyContent="center">
            <Spinner size="sm" color="#111723" mr={2} />
            <Text fontSize="14px" color="#4A5565">
              Loading {activeTab.toLowerCase()}...
            </Text>
          </Box>
        ) : (
          renderTabContent()
        )}
      </Box>
    </Box>
  );
};
