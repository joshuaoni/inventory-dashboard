import { Box, Flex, Text, Portal, Spinner } from '@chakra-ui/react';
import { ChevronDown } from 'lucide-react';
import { Meta4ERPInputField } from '../../ui/Meta4ERPInputField';
import { Meta4ERPButton } from '../../ui/Meta4ERPButton';
import { Filter } from '../../ui';
import { SearchIcon } from '../../ui/icons/SearchIcon';
import { WorkstationProjectsTable } from '../WorkstationProjectsTable';
import type { WorkstationDetailState } from '../useWorkstationDetail';

type WorkstationContentProps = Pick<
  WorkstationDetailState,
  | 'search'
  | 'setSearch'
  | 'selectedIds'
  | 'setSelectedIds'
  | 'bulkMenuOpen'
  | 'setBulkMenuOpen'
  | 'bulkMenuPos'
  | 'setBulkMenuPos'
  | 'bulkBtnRef'
  | 'filteredProjects'
  | 'incomingTransfers'
  | 'outgoingTransfers'
  | 'activeTab'
  | 'workstationId'
  | 'projectBucketMap'
  | 'isDesignWorkstationRoute'
  | 'isFulfillmentWorkstation'
  | 'isOmoleFinishedStore'
  | 'canDeliverCompleted'
  | 'fulfillmentPipelineProjects'
  | 'setSubmitDesignProjectId'
  | 'setSubmitDesignOpen'
  | 'setDeliverTarget'
  | 'getSearchPlaceholder'
  | 'handleExport'
  | 'isLoadingDashboard'
>;

export function WorkstationContent({
  search,
  setSearch,
  selectedIds,
  bulkMenuOpen,
  setBulkMenuOpen,
  bulkMenuPos,
  setBulkMenuPos,
  bulkBtnRef,
  filteredProjects,
  incomingTransfers,
  outgoingTransfers,
  activeTab,
  workstationId,
  projectBucketMap,
  isDesignWorkstationRoute,
  isFulfillmentWorkstation,
  isOmoleFinishedStore,
  canDeliverCompleted,
  fulfillmentPipelineProjects,
  setSubmitDesignProjectId,
  setSubmitDesignOpen,
  setDeliverTarget,
  getSearchPlaceholder,
  handleExport,
  setSelectedIds,
  isLoadingDashboard,
}: WorkstationContentProps) {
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
                placeholder={getSearchPlaceholder()}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                width="100%"
              />
            </Box>
            <Filter onClick={() => {}} />
          </Flex>
          <Flex alignItems="center" gap={4}>
            <Text fontSize="14px" color="#5E7490" fontWeight={500}>
              {selectedIds.length} out of {filteredProjects.length}
            </Text>
            <Box ref={bulkBtnRef} position="relative">
              <Meta4ERPButton
                bg={selectedIds.length > 0 ? "#111723" : "#8C9BB0"}
                color="white"
                cursor={selectedIds.length > 0 ? "pointer" : "not-allowed"}
                _hover={{ bg: selectedIds.length > 0 ? "#1e2a3a" : "#8C9BB0" }}
                onClick={() => {
                  if (selectedIds.length === 0) return;
                  if (!bulkMenuOpen && bulkBtnRef.current) {
                    const rect = bulkBtnRef.current.getBoundingClientRect();
                    setBulkMenuPos({ top: rect.bottom + 4, left: rect.left });
                  }
                  setBulkMenuOpen((v) => !v);
                }}>
                Bulk Action
                <ChevronDown size={16} style={{ marginLeft: 4 }} />
              </Meta4ERPButton>
              {bulkMenuOpen && (
                <Portal>
                  <Box
                    position="fixed"
                    top={0}
                    left={0}
                    right={0}
                    bottom={0}
                    zIndex={9998}
                    onClick={() => setBulkMenuOpen(false)}
                  />
                  <Box
                    position="fixed"
                    top={`${bulkMenuPos?.top ?? 0}px`}
                    left={`${bulkMenuPos?.left ?? 0}px`}
                    bg="white"
                    border="1px solid #E2E8F0"
                    borderRadius="8px"
                    boxShadow="0 4px 12px rgba(0,0,0,0.1)"
                    zIndex={9999}
                    minW="160px"
                    py={1}>
                    <Box
                      px={3}
                      py={2}
                      cursor="pointer"
                      _hover={{ bg: '#F7F8FA' }}
                      onClick={handleExport}>
                      <Text fontSize="13px" color="#111723">Export</Text>
                    </Box>
                  </Box>
                </Portal>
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
            />
          ) : (
            <Text color="#4A5565" fontSize="14px">No active projects at this station.</Text>
          )}
        </Box>
      )}

      {filteredProjects.length > 0 ? (
        <WorkstationProjectsTable
          data={filteredProjects}
          incomingTransfers={incomingTransfers}
          outgoingTransfers={outgoingTransfers}
          activeTab={activeTab}
          workstationId={workstationId}
          projectBucketMap={projectBucketMap}
          isDesignWorkstation={isDesignWorkstationRoute}
          isFulfillmentWorkstation={isFulfillmentWorkstation}
          onOpenSubmitDesign={(projectId) => {
            setSubmitDesignProjectId(projectId);
            setSubmitDesignOpen(true);
          }}
          onRequestDeliver={
            canDeliverCompleted && !isOmoleFinishedStore
              ? (p) => setDeliverTarget(p)
              : undefined
          }
          onSelectionChange={setSelectedIds}
        />
      ) : isLoadingDashboard ? (
        <Box mt={8} display="flex" justifyContent="center">
          <Spinner color="#1447E6" />
        </Box>
      ) : (
        <Box mt={8}>
          <Text color="#4A5565">
            No {activeTab === 'All' ? '' : activeTab.toLowerCase()} projects found for this
            workstation.
          </Text>
        </Box>
      )}
    </Box>
  );
}
