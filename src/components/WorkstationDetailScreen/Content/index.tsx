import { useState, useMemo, useEffect } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { Meta4Loader } from '../../ui/Meta4Loader';
import { Meta4ERPInputField } from '../../ui/Meta4ERPInputField';
import { Filter } from '../../ui';
import { SearchIcon } from '../../ui/icons/SearchIcon';
import { WorkstationProjectsTable } from '../WorkstationProjectsTable';
import {
  WorkstationFilterModal,
  defaultWorkstationFilter,
  workstationFilterIsActive,
  type WorkstationFilterState,
} from '../Filter';
import { DESIGN_STATUS_TAB_LABEL, formatDesignStatusLabel } from '../../../utils/designWorkstationStatus';
import type { WorkstationDetailState } from '../hooks/useWorkstationDetail';
import type { Project } from '../../../store/projectStore';

type WorkstationContentProps = Pick<
  WorkstationDetailState,
  | 'search'
  | 'setSearch'
  | 'filteredProjects'
  | 'incomingTransfers'
  | 'outgoingTransfers'
  | 'activeTab'
  | 'workstationId'
  | 'projectBucketMap'
  | 'isDesignWorkstationRoute'
  | 'isFulfillmentWorkstation'
  | 'isOmoleFinishedStore'
  | 'isProductionWorkstationRoute'
  | 'pipelineQuantityByProject'
  | 'pipelinePage'
  | 'setPipelinePage'
  | 'pipelineTotalPages'
  | 'canDeliverCompleted'
  | 'fulfillmentPipelineProjects'
  | 'setSubmitDesignProjectId'
  | 'setSubmitDesignOpen'
  | 'setDeliverTarget'
  | 'isLoadingDashboard'
  | 'projectStateMap'
  | 'designRawStatusMap'
  | 'tabs'
  | 'designTabList'
  | 'handleTabChange'
>;

function applyWorkstationFilter(
  projects: Project[],
  filters: WorkstationFilterState,
  workstationId: string | undefined,
  projectStateMap: Map<string, string>,
  designRawStatusMap: Map<string, string>,
  isDesignWorkstationRoute: boolean,
): Project[] {
  return projects.filter((p) => {
    if (filters.assignee) {
      const ws = p.workstations?.find((w) => String(w.id) === String(workstationId));
      const names = (ws?.assignedTo ?? []).join(' ').toLowerCase();
      if (!names.includes(filters.assignee.toLowerCase())) return false;
    }

    if (filters.startDate) {
      const raw = p.rawStartDate ?? p.dateStarted;
      if (!raw || raw < filters.startDate) return false;
    }

    if (filters.endDate) {
      const raw = p.rawDeadline ?? p.deadline;
      if (!raw || raw > filters.endDate) return false;
    }

    if (filters.statuses.length > 0) {
      let stateLabel: string;
      if (isDesignWorkstationRoute) {
        if (p.status === 'On Hold') {
          stateLabel = 'Paused Designs';
        } else {
          const designStatus = designRawStatusMap.get(p.id) ?? '';
          stateLabel = DESIGN_STATUS_TAB_LABEL[designStatus] ?? formatDesignStatusLabel(designStatus);
        }
      } else {
        stateLabel = projectStateMap.get(p.id) ?? p.status ?? '';
      }
      if (!filters.statuses.some((s) => s.toLowerCase() === stateLabel.toLowerCase())) return false;
    }

    return true;
  });
}

export function WorkstationContent({
  search,
  setSearch,
  filteredProjects,
  incomingTransfers,
  outgoingTransfers,
  activeTab,
  workstationId,
  projectBucketMap,
  isDesignWorkstationRoute,
  isFulfillmentWorkstation,
  isOmoleFinishedStore,
  isProductionWorkstationRoute,
  pipelineQuantityByProject,
  pipelinePage,
  setPipelinePage,
  pipelineTotalPages,
  canDeliverCompleted,
  fulfillmentPipelineProjects,
  setSubmitDesignProjectId,
  setSubmitDesignOpen,
  setDeliverTarget,
  isLoadingDashboard,
  projectStateMap,
  designRawStatusMap,
  tabs,
  designTabList,
  handleTabChange,
}: WorkstationContentProps) {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState<WorkstationFilterState>(defaultWorkstationFilter);

  useEffect(() => {
    setFilters((prev) => ({ ...prev, statuses: [] }));
  }, [activeTab]);

  const statusOptions = useMemo(() => {
    const list = isDesignWorkstationRoute ? designTabList : tabs;
    return (list as readonly string[]).filter((t) => t !== 'All');
  }, [isDesignWorkstationRoute, designTabList, tabs]);

  const displayProjects = useMemo(
    () => workstationFilterIsActive(filters)
      ? applyWorkstationFilter(filteredProjects, filters, workstationId, projectStateMap, designRawStatusMap, isDesignWorkstationRoute)
      : filteredProjects,
    [filteredProjects, filters, workstationId, projectStateMap, designRawStatusMap, isDesignWorkstationRoute],
  );

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.assignee) n++;
    if (filters.startDate) n++;
    if (filters.endDate) n++;
    if (filters.statuses.length > 0) n++;
    return n;
  }, [filters]);

  return (
    <Box px={{ base: 4, md: 5 }} pb={8}>
      <Box pt={5} mb={6}>
        <Flex
          flexDirection={{ base: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems={{ base: 'stretch', md: 'flex-start' }}
          gap={4}>
          <Flex gap={2} alignItems="center" flex={1} maxW={{ md: '460px' }} w={{ base: '100%', md: 'auto' }}>
            <Box flex={1}>
              <Meta4ERPInputField
                icon={SearchIcon}
                type="text"
                placeholder="Search using project name or workstations"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                width="100%"
              />
            </Box>
            <Box position="relative">
              <Filter onClick={() => setIsFilterOpen(true)} />
              {activeFilterCount > 0 && (
                <Box
                  position="absolute"
                  top="-6px"
                  right="-6px"
                  minW="18px"
                  h="18px"
                  px="4px"
                  borderRadius="full"
                  bg="#1447E6"
                  color="white"
                  fontSize="10px"
                  fontWeight={700}
                  lineHeight="18px"
                  textAlign="center"
                  pointerEvents="none">
                  {activeFilterCount}
                </Box>
              )}
            </Box>
          </Flex>
        </Flex>
      </Box>

      {isFulfillmentWorkstation && activeTab !== 'Delivered' && (
        <Box mb={8}>
          <Text color="#4A5565" mb={2} fontWeight={500}>
            Work at this station
          </Text>
          {fulfillmentPipelineProjects.length > 0 ? (
            <WorkstationProjectsTable
              data={fulfillmentPipelineProjects}
              incomingTransfers={incomingTransfers}
              outgoingTransfers={outgoingTransfers}
              activeTab="All"
              workstationId={workstationId}
              projectBucketMap={projectBucketMap}
              isDesignWorkstation={isDesignWorkstationRoute}
              isFulfillmentWorkstation={isFulfillmentWorkstation}
              onOpenSubmitDesign={(projectId) => {
                setSubmitDesignProjectId(projectId);
                setSubmitDesignOpen(true);
              }}
              onTabChange={handleTabChange}
            />
          ) : (
            <Text color="#4A5565" fontSize="14px">No active projects at this station.</Text>
          )}
        </Box>
      )}

      {displayProjects.length > 0 ? (
        <WorkstationProjectsTable
          data={displayProjects}
          incomingTransfers={incomingTransfers}
          outgoingTransfers={outgoingTransfers}
          activeTab={activeTab}
          workstationId={workstationId}
          projectBucketMap={projectBucketMap}
          isDesignWorkstation={isDesignWorkstationRoute}
          isFulfillmentWorkstation={isFulfillmentWorkstation}
          pipelineQuantityByProject={
            isProductionWorkstationRoute ? pipelineQuantityByProject : undefined
          }
          serverPage={isProductionWorkstationRoute ? pipelinePage : undefined}
          serverTotalPages={isProductionWorkstationRoute ? pipelineTotalPages : undefined}
          onServerPageChange={isProductionWorkstationRoute ? setPipelinePage : undefined}
          onOpenSubmitDesign={(projectId) => {
            setSubmitDesignProjectId(projectId);
            setSubmitDesignOpen(true);
          }}
          onRequestDeliver={
            canDeliverCompleted && !isOmoleFinishedStore
              ? (p) => setDeliverTarget(p)
              : undefined
          }
          onTabChange={handleTabChange}
        />
      ) : isLoadingDashboard ? (
        <Box mt={8} display="flex" justifyContent="center">
          <Meta4Loader size={40} />
        </Box>
      ) : (
        <Box mt={8}>
          <Text color="#4A5565">
            No {activeTab === 'All' ? '' : activeTab.toLowerCase()} projects found for this
            workstation.
          </Text>
        </Box>
      )}

      <WorkstationFilterModal
        isOpen={isFilterOpen}
        filters={filters}
        statusOptions={statusOptions}
        showStatusFilter={activeTab === 'All'}
        onChange={setFilters}
        onClose={() => setIsFilterOpen(false)}
      />
    </Box>
  );
}
