import { Box, Button, Flex, Spinner, Text } from '@chakra-ui/react';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { IncomingBox } from './IncomingBox';
import { InProgressBox } from './InProgressBox';
import { TransferredBox } from './TransferredBox';
import type { Project } from '../../store/projectStore';
import type { TransferApiResponse } from '../../api/transfers';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import searchIcon from '../../assets/icons/search.svg';

const STANDARD_TABS = [
  'Incoming',
  'In Progress',
  'Paused',
  'Transferred',
] as const;
type StandardTabKey = (typeof STANDARD_TABS)[number];

const FULFILLMENT_TABS = ['Completed', 'Delivered'] as const;
type FulfillmentTabKey = (typeof FULFILLMENT_TABS)[number];

const OMOLE_FINISHED_STORE_TABS = ['In Progress', 'Completed'] as const;
type OmoleFinishedTabKey = (typeof OMOLE_FINISHED_STORE_TABS)[number];

function FulfillmentStatusBox({
  project,
  label,
  showDeliverButton,
  onDeliver,
}: {
  project: Project;
  label: string;
  showDeliverButton?: boolean;
  onDeliver?: (project: Project) => void;
}) {
  return (
    <Box
      bg="#F8F8F8"
      border="1px solid #E5E5E5"
      borderRadius="xl"
      overflow="hidden"
      p={0}
      mb={4}
      boxShadow="md"
    >
      <Box p={4}>
        <Text fontSize="18px" fontWeight={400} color="#111723">
          {project.name}
        </Text>
      </Box>
      <Box bg="white" p={4} spaceY={3}>
        <Text fontSize="14px" color="#0F2A39">
          {label}
        </Text>
        <Text color="#808080" fontSize="14px">
          Project ID: {project.idTag}
        </Text>
        <Text color="#091A23" fontSize="14px">
          Quantity: {project.quantity ?? 0}
        </Text>
        {showDeliverButton && onDeliver && label === 'Completed' && (
          <Button
            size="sm"
            mt={2}
            bg="#059669"
            color="white"
            _hover={{ bg: '#047857' }}
            onClick={() => onDeliver(project)}
          >
            Mark delivered
          </Button>
        )}
      </Box>
    </Box>
  );
}

interface WorkstationMobileViewProps {
  incomingProjects: Project[];
  inProgressProjects: Project[];
  pausedProjects: Project[];
  transferredProjects: Project[];
  workstationId?: string;
  incomingTransfers?: TransferApiResponse[];
  /** Fulfillment workstation: tabs are Completed / Delivered; active work shows above */
  fulfillmentStation?: boolean;
  fulfillmentCompletedProjects?: Project[];
  fulfillmentDeliveredProjects?: Project[];
  fulfillmentCanDeliverCompleted?: boolean;
  onDeliverCompletedProject?: (project: Project) => void;
  /** Omole-Finished-Store: only In Progress + Completed tabs */
  omoleFinishedStore?: boolean;
  omoleCompletedProjects?: Project[];
}

export const WorkstationMobileView = ({
  incomingProjects,
  inProgressProjects,
  pausedProjects,
  transferredProjects,
  workstationId,
  incomingTransfers,
  fulfillmentStation = false,
  fulfillmentCompletedProjects = [],
  fulfillmentDeliveredProjects = [],
  fulfillmentCanDeliverCompleted = false,
  onDeliverCompletedProject,
  omoleFinishedStore = false,
  omoleCompletedProjects = [],
}: WorkstationMobileViewProps) => {
  const [activeStandardTab, setActiveStandardTab] =
    useState<StandardTabKey>('Incoming');
  const [activeFulfillmentTab, setActiveFulfillmentTab] =
    useState<FulfillmentTabKey>('Completed');
  const [activeOmoleTab, setActiveOmoleTab] =
    useState<OmoleFinishedTabKey>('In Progress');

  useLayoutEffect(() => {
    if (fulfillmentStation) setActiveFulfillmentTab('Completed');
    else if (omoleFinishedStore) setActiveOmoleTab('In Progress');
    else setActiveStandardTab('Incoming');
  }, [fulfillmentStation, omoleFinishedStore, workstationId]);

  const activeTab = fulfillmentStation
    ? activeFulfillmentTab
    : omoleFinishedStore
      ? activeOmoleTab
      : activeStandardTab;

  const tabList = fulfillmentStation
    ? FULFILLMENT_TABS
    : omoleFinishedStore
      ? OMOLE_FINISHED_STORE_TABS
      : STANDARD_TABS;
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
      return name.includes(term) || idTag.includes(term);
    });
  }, [incomingProjects, search]);

  const filteredInProgress = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return inProgressProjects;
    return inProgressProjects.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return name.includes(term) || idTag.includes(term);
    });
  }, [inProgressProjects, search]);

  const filteredPaused = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return pausedProjects;
    return pausedProjects.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return name.includes(term) || idTag.includes(term);
    });
  }, [pausedProjects, search]);

  const filteredTransferred = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return transferredProjects;
    return transferredProjects.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return name.includes(term) || idTag.includes(term);
    });
  }, [transferredProjects, search]);

  const filteredFulfillmentCompleted = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return fulfillmentCompletedProjects;
    return fulfillmentCompletedProjects.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return name.includes(term) || idTag.includes(term);
    });
  }, [fulfillmentCompletedProjects, search]);

  const filteredFulfillmentDelivered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return fulfillmentDeliveredProjects;
    return fulfillmentDeliveredProjects.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return name.includes(term) || idTag.includes(term);
    });
  }, [fulfillmentDeliveredProjects, search]);

  const filteredOmoleCompleted = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return omoleCompletedProjects;
    return omoleCompletedProjects.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return name.includes(term) || idTag.includes(term);
    });
  }, [omoleCompletedProjects, search]);

  const renderTabContent = () => {
    if (omoleFinishedStore) {
      if (activeTab === 'In Progress') {
        return filteredInProgress.map((p) => (
          <InProgressBox key={p.id} project={p} workstationId={workstationId} />
        ));
      }
      return filteredOmoleCompleted.map((p) => (
        <FulfillmentStatusBox key={p.id} project={p} label="Completed" />
      ));
    }

    if (fulfillmentStation) {
      if (activeTab === 'Completed') {
        return filteredFulfillmentCompleted.map((p) => (
          <FulfillmentStatusBox
            key={p.id}
            project={p}
            label="Completed"
            showDeliverButton={fulfillmentCanDeliverCompleted}
            onDeliver={onDeliverCompletedProject}
          />
        ));
      }
      return filteredFulfillmentDelivered.map((p) => (
        <FulfillmentStatusBox key={p.id} project={p} label="Delivered" />
      ));
    }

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

      {fulfillmentStation && (
        <Box mb={5}>
          <Text fontSize="13px" fontWeight={600} color="#4A5565" mb={2}>
            Work at this station
          </Text>
          {filteredIncoming.map((p) => (
            <IncomingBox
              key={`in-${p.id}`}
              project={p}
              workstationId={workstationId}
              incomingTransfers={incomingTransfers}
            />
          ))}
          {filteredInProgress.map((p) => (
            <InProgressBox
              key={`ip-${p.id}`}
              project={p}
              workstationId={workstationId}
            />
          ))}
          {filteredPaused.map((p) => (
            <InProgressBox
              key={`ps-${p.id}`}
              project={p}
              workstationId={workstationId}
            />
          ))}
          {filteredTransferred.map((p) => (
            <TransferredBox key={`tr-${p.id}`} project={p} />
          ))}
          {filteredIncoming.length === 0 &&
            filteredInProgress.length === 0 &&
            filteredPaused.length === 0 &&
            filteredTransferred.length === 0 && (
              <Text fontSize="14px" color="#4A5565">
                No active projects at this station.
              </Text>
            )}
        </Box>
      )}

      <Flex bg="white" mb={4} borderBottom="1px solid #D1D5DC">
        {tabList.map((tab) => {
          const isActive = tab === activeTab;
          return (
            <Box
              key={tab}
              flex={1}
              py={2}
              textAlign="center"
              cursor="pointer"
              borderBottom={
                isActive ? '2px solid #1447E6' : '2px solid transparent'
              }
              onClick={() => {
                if (fulfillmentStation) {
                  setActiveFulfillmentTab(tab as FulfillmentTabKey);
                } else if (omoleFinishedStore) {
                  setActiveOmoleTab(tab as OmoleFinishedTabKey);
                } else {
                  setActiveStandardTab(tab as StandardTabKey);
                }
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
          <Box
            py={6}
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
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
