import { useState } from "react";
import { Box, Flex, Text, Image, Spinner } from "@chakra-ui/react";
import { Search } from "lucide-react";
import { useSupportLog } from "../useSupportLog";
import { useSupportLogContent } from "../Content/useSupportLogContent";
import { SupportRequestCard } from "./SupportRequestCard";
import { Meta4ERPInputField } from "../../ui/Meta4ERPInputField";
import { Filter } from "../../ui";
import { Pagination } from "../../NewActivityLogs/Pagination";
import { SupportDetailsModal } from "../../SupportDesk/SupportDetailsModal";
import { SupportFilterModal } from "../../SupportDesk/SupportFilterModal";
import { SupportRequestModal } from "../../SupportDesk/SupportRequestModal";
import emptySupportDeskImage from "../../../assets/empty-support-desk.png";
import { MobileFABMenu } from "./MobileFABMenu";
import penIcon from "../../../assets/icons/pay-by-check.svg";
import tvIcon from "../../../assets/icons/modern-tv-issue.svg";

export function SupportLogMobileView() {
  const [fabOpen, setFabOpen] = useState(false);
  const {
    title,
    tabs,
    activeTab,
    setActiveTab,
    supportModalOpen,
    supportModalType,
    closeSupportModal,
    handleAction,
  } = useSupportLog();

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
    data,
    isLoading,
    setAppliedFilters,
    page,
    totalPages,
    setPage,
    refetch,
  } = useSupportLogContent(activeTab);

  return (
    <Box bg="#F7F9FC" minH="100vh">
      {/* Header Row */}
      <Box px={1} pt={7} pb={4}>
        <Flex align="center" justify="space-between" mb={1}>
          <Text fontSize="28px" fontWeight={600} color="#102A3C" letterSpacing="-0.56px">
            {title}
          </Text>
        </Flex>
      </Box>

      {/* Search & Filter Toolbar */}
      <Box px={1} pb={8}>
        <Flex gap={2} w="100%">
          <Meta4ERPInputField
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={Search}
            width="100%"
            height="40px"
            bg="#FFFFFF"
            borderColor="#D1D5DB"
            fontSize="14px"
            placeholderColor="#7890A2"
          />
          <Filter onClick={() => setIsFilterModalOpen(true)} />
        </Flex>
      </Box>

      {/* Pill Tab Bar */}
      <Flex
        overflowX="auto"
        px={1}
        gap={2}
        pb={8}
        css={{ '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none' }}
      >
        {tabs.map((tab) => {
          const isActive = tab === activeTab;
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
              }}
            >
              <Text
                fontSize="14px"
                fontWeight={500}
                color={isActive ? 'white' : '#223E58'}
                whiteSpace="nowrap"
              >
                {tab}
              </Text>
            </Box>
          );
        })}
      </Flex>

      {/* List content */}
      <Box px={1} pb={4}>
        {isLoading ? (
          <Flex py={8} justify="center" align="center" gap={3}>
            <Spinner size="md" color="#1447E6" />
            <Text fontSize="14px" color="#4A5565">
              Loading support requests...
            </Text>
          </Flex>
        ) : data.length === 0 ? (
          <Flex
            minH="40vh"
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
            <Text color="#102A3C" fontSize="20px" fontWeight={700} mt={2}>
              No Requests Found
            </Text>
            <Text color="#5E7490" fontSize="13px" textAlign="center" maxW="300px" px={4}>
              There are no support tickets or suggestions matching this segment or filter criteria.
            </Text>
          </Flex>
        ) : (
          <Box display="flex" flexDirection="column" gap={1}>
            {data.map((item) => (
              <SupportRequestCard
                key={item.id}
                item={item}
                activeTab={activeTab}
                isStaff={isStaff}
                onViewDetails={(action) => handleViewDetails(item, action)}
              />
            ))}
          </Box>
        )}
      </Box>

      {/* Pagination wrapper */}
      <Box px={1} pb={8}>
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </Box>

      <MobileFABMenu
        isOpen={fabOpen}
        onOpen={() => setFabOpen(true)}
        onClose={() => setFabOpen(false)}
        onAction={handleAction}
        items={[
          {
            label: "Issue Report",
            value: "Report an issue",
            icon: tvIcon,
          },
          {
            label: "Feature Request",
            value: "Suggest a feature",
            icon: penIcon,
          },
        ]}
      />

      <SupportRequestModal
        isOpen={supportModalOpen}
        type={supportModalType}
        onClose={closeSupportModal}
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
