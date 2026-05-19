import { Box, Flex, Spinner, Text, Image } from "@chakra-ui/react";
import { Search } from "lucide-react";
import { Meta4ERPTable } from "../../ui/Meta4ERPTable";
import { Meta4ERPInputField } from "../../ui/Meta4ERPInputField";
import { SupportFilterModal } from "../../SupportDesk/SupportFilterModal";
import { Filter } from "../../ui";
import { SupportActionMenu } from "./ActionMenu";
import { SupportDetailsModal } from "../../SupportDesk/SupportDetailsModal";
import { Pagination } from "../../NewActivityLogs/Pagination";
import { useSupportLogContent } from "./useSupportLogContent";
import emptySupportDeskImage from "../../../assets/empty-support-desk.png";

interface SupportLogContentProps {
  activeTab: string;
}

export function SupportLogContent({ activeTab }: SupportLogContentProps) {
  const {
    isStaff,
    isFilterModalOpen,
    setIsFilterModalOpen,
    searchQuery,
    setSearchQuery,
    searchPlaceholder,
    viewingItem,
    initialAction,
    isDetailsModalOpen,
    closeDetailsModal,
    handleViewDetails,
    isFeatureTab,
    isClosedTab,
    isRaisedTab,
    isAssignedTab,
    columns,
    data,
    isLoading,
    setAppliedFilters,
    page,
    totalPages,
    setPage,
    refetch,
  } = useSupportLogContent(activeTab);

  if (isLoading) {
    return (
      <Box p={{ base: 4, md: 5 }}>
        <Box borderWidth="1px" borderRadius="12px" p={10}>
          <Flex alignItems="center" justifyContent="center" gap={3}>
            <Spinner size="md" color="#1447E6" />
            <Text fontSize="14px" color="#4A5565">Loading support requests...</Text>
          </Flex>
        </Box>
      </Box>
    );
  }

  return (
    <Box p={{ base: 4, md: 5 }}>
      {/* Toolbar */}
      <Flex mb={6} justifyContent="space-between" alignItems="center" gap={4}>
        <Flex gap={2}>
          <Meta4ERPInputField
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={Search}
            width="300px"
            height="40px"
            bg="#FFFFFF"
            borderColor="#D1D5DB"
            fontSize="14px"
            placeholderColor="#7890A2"
          />
          <Filter onClick={() => setIsFilterModalOpen(true)} />
        </Flex>
      </Flex>

      {/* Table */}
      <Meta4ERPTable
        data={data}
        columns={columns}
        showCheckboxes={true}
        stickyHeader={true}
        maxHeight="calc(100vh - 240px)"
        pageSize={0}
        actions={[
          {
            render: (item) => (
              <SupportActionMenu
                activeTab={activeTab}
                isStaff={isStaff}
                item={item}
                onViewDetails={(action) => handleViewDetails(item, action)}
              />
            ),
          },
        ]}
        emptyState={
          <Flex
            minH="50vh"
            direction="column"
            alignItems="center"
            justifyContent="center"
            gap={4}
            py={10}
            borderWidth="1px"
            borderColor="#E7EBF0"
            borderRadius="12px"
            bg="white"
            w="100%"
          >
            <Image src={emptySupportDeskImage} alt="No requests" w="100px" />
            <Text color="#102A3C" fontSize="24px" fontWeight={700} mt={2}>
              No Requests Found
            </Text>
            <Text color="#5E7490" fontSize="14px" textAlign="center" maxW="400px">
              There are no support tickets or suggestions matching this segment or filter criteria.
            </Text>
          </Flex>
        }
      />

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      <SupportDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={closeDetailsModal}
        item={viewingItem}
        isFeatureRequest={isFeatureTab}
        isClosed={isClosedTab}
        isFeature={isFeatureTab}
        isStaff={isStaff}
        isRaised={isRaisedTab}
        isAssigned={isAssignedTab}
        initialAction={initialAction}
        onSuccess={refetch}
      />
      <SupportFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={setAppliedFilters}
      />
    </Box>
  );
}
