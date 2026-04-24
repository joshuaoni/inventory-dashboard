import { Box, Button, Flex, Spinner, Text } from '@chakra-ui/react';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { IncomingBox } from './IncomingBox';
import { InProgressBox } from './InProgressBox';
import { TransferredBox } from './TransferredBox';
import type { Project } from '../../store/projectStore';
import type { TransferApiResponse } from '../../api/transfers';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import searchIcon from '../../assets/icons/search.svg';
import {
  DESIGN_WORKSTATION_TABS,
  getDesignStatusAtStation,
  designWorkstationBucketLabel,
} from '../../utils/designWorkstationStatus';

const STANDARD_TABS = [
  'Incoming',
  'In Progress',
  'Paused',
  'Transferred',
] as const;
type StandardTabKey = (typeof STANDARD_TABS)[number];

const FULFILLMENT_TABS = ['Pending Delivery', 'Delivered'] as const;
type FulfillmentTabKey = (typeof FULFILLMENT_TABS)[number];

const OMOLE_FINISHED_STORE_TABS = ['In Progress'] as const;
type OmoleFinishedTabKey = (typeof OMOLE_FINISHED_STORE_TABS)[number];

type DesignMobileTabKey = (typeof DESIGN_WORKSTATION_TABS)[number];

function FulfillmentStatusBox({
  project,
  label,
  showDeliverButton,
  onDeliver,
  onSubmitDesign,
}: {
  project: Project;
  label: string;
  showDeliverButton?: boolean;
  onDeliver?: (project: Project) => void;
  /** Design workstation: resubmit after rejection */
  onSubmitDesign?: (projectId: string) => void;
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
        {onSubmitDesign && label === 'Rejected' && (
          <Button
            size="sm"
            mt={2}
            w="100%"
            bg="#111723"
            color="white"
            borderRadius="8px"
            _hover={{ bg: '#2D3748' }}
            onClick={() => onSubmitDesign(project.id)}
          >
            Submit design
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
  /** Omole-Finished-Store: single In Progress tab */
  omoleFinishedStore?: boolean;
  /** Design workstation: tabs follow design workflow buckets from the dashboard API. */
  designWorkstation?: boolean;
  /** When set, tab lists filter by {@link StationDesignStatus} at this station (merged dashboard projects). */
  designProjectsPool?: Project[];
  /** Design workstation: open submit-design flow for a project (e.g. from Rejected tab). */
  onOpenSubmitDesign?: (projectId: string) => void;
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
  designWorkstation = false,
  designProjectsPool,
  onOpenSubmitDesign,
}: WorkstationMobileViewProps) => {
  const [activeStandardTab, setActiveStandardTab] =
    useState<StandardTabKey>('Incoming');
  const [activeFulfillmentTab, setActiveFulfillmentTab] =
    useState<FulfillmentTabKey>('Pending Delivery');
  const [activeOmoleTab, setActiveOmoleTab] =
    useState<OmoleFinishedTabKey>('In Progress');
  const [activeDesignTab, setActiveDesignTab] =
    useState<DesignMobileTabKey>('All');

  useLayoutEffect(() => {
    if (fulfillmentStation) setActiveFulfillmentTab('Pending Delivery');
    else if (omoleFinishedStore) setActiveOmoleTab('In Progress');
    else if (designWorkstation) setActiveDesignTab('All');
    else setActiveStandardTab('Incoming');
  }, [fulfillmentStation, omoleFinishedStore, designWorkstation, workstationId]);

  const activeTab = fulfillmentStation
    ? activeFulfillmentTab
    : omoleFinishedStore
      ? activeOmoleTab
      : designWorkstation
        ? activeDesignTab
        : activeStandardTab;

  const tabList = fulfillmentStation
    ? FULFILLMENT_TABS
    : omoleFinishedStore
      ? OMOLE_FINISHED_STORE_TABS
      : designWorkstation
        ? DESIGN_WORKSTATION_TABS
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

  const designListForActiveTab = useMemo(() => {
    if (!designWorkstation || !workstationId || designProjectsPool === undefined) return [];
    const tab = activeDesignTab;
    const base =
      tab === 'All'
        ? designProjectsPool.filter(
            (p) => getDesignStatusAtStation(p, workstationId) !== 'ACCEPTED'
          )
        : designProjectsPool.filter(
            (p) =>
              designWorkstationBucketLabel(getDesignStatusAtStation(p, workstationId)) === tab
          );
    const term = search.trim().toLowerCase();
    if (!term) return base;
    return base.filter((p) => {
      const name = p.name?.toLowerCase() ?? '';
      const idTag = p.idTag?.toLowerCase() ?? '';
      return name.includes(term) || idTag.includes(term);
    });
  }, [
    designWorkstation,
    workstationId,
    designProjectsPool,
    activeDesignTab,
    search,
  ]);

  const renderTabContent = () => {
    if (omoleFinishedStore) {
      return filteredTransferred.map((p) => (
        <InProgressBox key={p.id} project={p} workstationId={workstationId} />
      ));
    }

    if (designWorkstation && workstationId && designProjectsPool !== undefined) {
      const list = designListForActiveTab;

      if (activeTab === 'All') {
        return list.map((p) => {
          const s = getDesignStatusAtStation(p, workstationId);
          const key = `${p.id}-${s}`;
          if (designWorkstationBucketLabel(s) === 'Incoming') {
            return (
              <IncomingBox
                key={key}
                project={p}
                workstationId={workstationId}
                incomingTransfers={incomingTransfers}
              />
            );
          }
          if (s === 'IN_PROGRESS') {
            return <InProgressBox key={key} project={p} workstationId={workstationId} />;
          }
          if (s === 'IN_REVIEW') {
            return <TransferredBox key={key} project={p} />;
          }
          if (s === 'REJECTED') {
            return (
              <FulfillmentStatusBox
                key={key}
                project={p}
                label="Rejected"
                onSubmitDesign={onOpenSubmitDesign}
              />
            );
          }
          return null;
        });
      }

      if (activeTab === 'Incoming') {
        return list.map((p) => (
          <IncomingBox
            key={p.id}
            project={p}
            workstationId={workstationId}
            incomingTransfers={incomingTransfers}
          />
        ));
      }
      if (activeTab === 'In progress') {
        return list.map((p) => (
          <InProgressBox key={p.id} project={p} workstationId={workstationId} />
        ));
      }
      if (activeTab === 'In review') {
        return list.map((p) => <TransferredBox key={p.id} project={p} />);
      }
      if (activeTab === 'Accepted' || activeTab === 'Rejected') {
        return list.map((p) => (
          <FulfillmentStatusBox
            key={p.id}
            project={p}
            label={activeTab}
            onSubmitDesign={activeTab === 'Rejected' ? onOpenSubmitDesign : undefined}
          />
        ));
      }
      return null;
    }

    if (fulfillmentStation) {
      if (activeTab === 'Pending Delivery') {
        const pipeline = [
          ...filteredIncoming.map((p) => ({ p, label: 'Incoming' })),
          ...filteredInProgress.map((p) => ({ p, label: 'In Progress' })),
          ...filteredPaused.map((p) => ({ p, label: 'Paused' })),
          ...filteredTransferred.map((p) => ({ p, label: 'Transferred' })),
          ...filteredFulfillmentCompleted.map((p) => ({ p, label: 'Completed' })),
        ];
        return pipeline.map(({ p, label }) => (
          <FulfillmentStatusBox
            key={p.id}
            project={p}
            label={label}
            showDeliverButton={fulfillmentCanDeliverCompleted && label === 'Completed'}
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

      <Flex
        bg="white"
        mb={4}
        borderBottom="1px solid #D1D5DC"
        overflowX="auto"
        css={{ WebkitOverflowScrolling: 'touch' }}
      >
        {tabList.map((tab) => {
          const isActive = tab === activeTab;
          return (
            <Box
              key={tab}
              flex="1 0 auto"
              minW="fit-content"
              px={2}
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
                } else if (designWorkstation) {
                  setActiveDesignTab(tab as DesignMobileTabKey);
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
