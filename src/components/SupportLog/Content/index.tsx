import { Box, Flex } from "@chakra-ui/react";
import { Search } from "lucide-react";
import { Meta4ERPTable } from "../../ui/Meta4ERPTable";
import { Meta4ERPInputField } from "../../ui/Meta4ERPInputField";
import { SupportFilterModal } from "../../SupportDesk/SupportFilterModal";
import { Filter } from "../../ui";
import { SupportActionMenu } from "./ActionMenu";
import { SupportDetailsModal } from "../../SupportDesk/SupportDetailsModal";
import { useSupportLogContent } from "./useSupportLogContent";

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
  } = useSupportLogContent({ activeTab });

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
        actions={[
          {
            render: (item) => (
              <SupportActionMenu
                activeTab={activeTab}
                isStaff={isStaff}
                onViewDetails={(action) => handleViewDetails(item, action)}
              />
            ),
          },
        ]}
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
      />
      <SupportFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        onApply={(filters) => console.log("Filters applied:", filters)}
      />
    </Box>
  );
}
