import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import { TabContent } from './TabContent';
import type { Project } from '../../store/projectStore';
import type { TransferApiResponse } from '../../api/transfers';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { SearchIcon } from '../ui/icons/SearchIcon';
import {
  DESIGN_WORKSTATION_TABS,
  DESIGN_STATUS_TAB_LABEL,
} from '../../utils/designWorkstationStatus';

const STANDARD_TABS = ['Incoming', 'In Progress', 'Paused', 'Transferred'] as const;
const FULFILLMENT_TABS = ['Pending Delivery', 'Delivered'] as const;
const OMOLE_FINISHED_STORE_TABS = ['In Progress'] as const;

interface WorkstationMobileViewProps {
  workstationName?: string;
  tabCounts?: Record<string, number>;
  isStaffUser?: boolean;
  incomingProjects: Project[];
  inProgressProjects: Project[];
  pausedProjects: Project[];
  transferredProjects: Project[];
  workstationId?: string;
  incomingTransfers?: TransferApiResponse[];
  fulfillmentStation?: boolean;
  fulfillmentCompletedProjects?: Project[];
  fulfillmentDeliveredProjects?: Project[];
  fulfillmentCanDeliverCompleted?: boolean;
  onDeliverCompletedProject?: (project: Project) => void;
  omoleFinishedStore?: boolean;
  designWorkstation?: boolean;
  designProjectsPool?: Project[];
  designRawStatusMap?: Map<string, string>;
  onOpenSubmitDesign?: (projectId: string) => void;
  isLoadingDashboard?: boolean;
}

function filterBySearch(projects: Project[], term: string) {
  if (!term) return projects;
  return projects.filter((p) => {
    const name = p.name?.toLowerCase() ?? '';
    const idTag = p.idTag?.toLowerCase() ?? '';
    return name.includes(term) || idTag.includes(term);
  });
}

export const WorkstationMobileView = ({
  workstationName,
  tabCounts,
  isStaffUser = false,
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
  designRawStatusMap,
  onOpenSubmitDesign,
  isLoadingDashboard = false,
}: WorkstationMobileViewProps) => {
  const tabList = fulfillmentStation
    ? FULFILLMENT_TABS
    : omoleFinishedStore
      ? OMOLE_FINISHED_STORE_TABS
      : designWorkstation
        ? DESIGN_WORKSTATION_TABS
        : STANDARD_TABS;

  const defaultTab = fulfillmentStation
    ? 'Pending Delivery'
    : omoleFinishedStore
      ? 'In Progress'
      : designWorkstation
        ? 'All'
        : 'Incoming';

  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [search, setSearch] = useState('');
  const [isTabLoading, setIsTabLoading] = useState(false);

  const resetKey = `${workstationId ?? ''}-${Number(fulfillmentStation)}-${Number(omoleFinishedStore)}-${Number(designWorkstation)}`;
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    setActiveTab(defaultTab);
  }

  useEffect(() => {
    if (!isTabLoading) return;
    const timer = setTimeout(() => setIsTabLoading(false), 200);
    return () => clearTimeout(timer);
  }, [isTabLoading]);

  const term = search.trim().toLowerCase();
  const filteredIncoming = useMemo(() => filterBySearch(incomingProjects, term), [incomingProjects, term]);
  const filteredInProgress = useMemo(() => filterBySearch(inProgressProjects, term), [inProgressProjects, term]);
  const filteredPaused = useMemo(() => filterBySearch(pausedProjects, term), [pausedProjects, term]);
  const filteredTransferred = useMemo(() => filterBySearch(transferredProjects, term), [transferredProjects, term]);
  const filteredFulfillmentCompleted = useMemo(() => filterBySearch(fulfillmentCompletedProjects, term), [fulfillmentCompletedProjects, term]);
  const filteredFulfillmentDelivered = useMemo(() => filterBySearch(fulfillmentDeliveredProjects, term), [fulfillmentDeliveredProjects, term]);

  const designListForActiveTab = useMemo(() => {
    if (!designWorkstation || !workstationId || designProjectsPool === undefined) return [];
    const base =
      activeTab === 'All'
        ? designProjectsPool
        : designProjectsPool.filter((p) => {
            const tabLabel = DESIGN_STATUS_TAB_LABEL[designRawStatusMap?.get(p.id) ?? ''] ?? '';
            return tabLabel === activeTab;
          });
    return filterBySearch(base, term);
  }, [designWorkstation, workstationId, designProjectsPool, designRawStatusMap, activeTab, term]);

  const localCounts: Record<string, number> = {
    Incoming: incomingProjects.length,
    'In Progress': inProgressProjects.length,
    Paused: pausedProjects.length,
    Transferred: transferredProjects.length,
    'Pending Delivery':
      incomingProjects.length +
      inProgressProjects.length +
      pausedProjects.length +
      transferredProjects.length +
      fulfillmentCompletedProjects.length,
    Delivered: fulfillmentDeliveredProjects.length,
  };

  const getCount = (tab: string) => tabCounts?.[tab] ?? localCounts[tab] ?? 0;

  return (
    <Box bg="#F7F9FC" minH="100vh">
      {/* Header */}
      <Box px={4} pt={7} pb={3}>
        <Flex align="center" gap={2} mb={1}>
          {workstationName && (
            <Text fontSize="28px" fontWeight={600} color="#102A3C" letterSpacing="-0.56px">
              {workstationName}
            </Text>
          )}
          {designWorkstation && (
            <Box
              px={2}
              py={0.5}
              fontSize="xs"
              fontWeight={600}
              borderRadius="full"
              bg="#E9EEF9"
              color="#4A5565"
              flexShrink={0}>
              DSG
            </Box>
          )}
        </Flex>
        {designWorkstation && isStaffUser && (
          <Text fontSize="13px" color="#4A5565" mb={2}>
            Projects assigned to you at this station (or unassigned)
          </Text>
        )}
        <Box mt={3}>
          <Meta4ERPInputField
            icon={SearchIcon}
            placeholder="Search projects"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            width="100%"
          />
        </Box>
      </Box>

      {/* Pill tab bar */}
      <Flex
        overflowX="auto"
        px={4}
        gap={2}
        pb={3}
        css={{ '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none' }}>
        {tabList.map((tab) => {
          const isActive = tab === activeTab;
          const count = getCount(tab);
          return (
            <Box
              key={tab}
              flexShrink={0}
              px={5}
              py={2.5}
              borderRadius="full"
              bg={isActive ? '#111723' : '#EDF0F4'}
              cursor="pointer"
              onClick={() => {
                setActiveTab(tab);
                setIsTabLoading(true);
              }}>
              <Text
                fontSize="14px"
                fontWeight={500}
                color={isActive ? 'white' : '#8C9BB0'}
                whiteSpace="nowrap">
                {tab}
                {count > 0 ? ` (${count})` : ''}
              </Text>
            </Box>
          );
        })}
      </Flex>

      {/* Tab content */}
      <Box px={4} pb={8}>
        {isTabLoading ? (
          <Flex py={8} justify="center" align="center" gap={3}>
            <Spinner size="sm" color="#111723" />
            <Text fontSize="14px" color="#4A5565">
              Loading…
            </Text>
          </Flex>
        ) : (
          <TabContent
            activeTab={activeTab}
            workstationId={workstationId}
            incomingTransfers={incomingTransfers}
            incomingProjects={incomingProjects}
            filteredIncoming={filteredIncoming}
            inProgressProjects={inProgressProjects}
            filteredInProgress={filteredInProgress}
            pausedProjects={pausedProjects}
            filteredPaused={filteredPaused}
            transferredProjects={transferredProjects}
            filteredTransferred={filteredTransferred}
            fulfillmentStation={fulfillmentStation}
            filteredFulfillmentCompleted={filteredFulfillmentCompleted}
            fulfillmentDeliveredProjects={fulfillmentDeliveredProjects}
            filteredFulfillmentDelivered={filteredFulfillmentDelivered}
            fulfillmentCanDeliverCompleted={fulfillmentCanDeliverCompleted}
            onDeliverCompletedProject={onDeliverCompletedProject}
            omoleFinishedStore={omoleFinishedStore}
            designWorkstation={designWorkstation}
            designProjectsPool={designProjectsPool}
            designListForActiveTab={designListForActiveTab}
            designRawStatusMap={designRawStatusMap}
            onOpenSubmitDesign={onOpenSubmitDesign}
            isLoadingDashboard={isLoadingDashboard}
          />
        )}
      </Box>
    </Box>
  );
};
