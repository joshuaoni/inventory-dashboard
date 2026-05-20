import { Box, Flex, Text, Image, Spinner } from "@chakra-ui/react";
import { Search, ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
import { useSupportLog } from "../useSupportLog";
import { useSupportLogContent } from "../Content/useSupportLogContent";
import { SupportRequestCard } from "./SupportRequestCard";
import { Meta4ERPButton } from "../../ui/Meta4ERPButton";
import { Meta4ERPInputField } from "../../ui/Meta4ERPInputField";
import { Filter } from "../../ui";
import { Pagination } from "../../NewActivityLogs/Pagination";
import { SupportDetailsModal } from "../../SupportDesk/SupportDetailsModal";
import { SupportFilterModal } from "../../SupportDesk/SupportFilterModal";
import { SupportRequestModal } from "../../SupportDesk/SupportRequestModal";
import emptySupportDeskImage from "../../../assets/empty-support-desk.png";

export function SupportLogMobileView() {
  const {
    title,
    tabs,
    activeTab,
    setActiveTab,
    supportModalOpen,
    supportModalType,
    closeSupportModal,
    handleAction,
    menuOpen,
    menuPos,
    triggerRef,
    menuRef,
    toggleMenu,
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
          <Box ref={triggerRef}>
            <Meta4ERPButton
              bg="#102A3C"
              _hover={{ bg: "#1A3A52" }}
              height="40px"
              borderRadius="8px"
              px={4}
              fontSize="14px"
              display="flex"
              alignItems="center"
              gap={2}
              onClick={toggleMenu}
            >
              <ChevronDown size={16} />
              Create New
            </Meta4ERPButton>
          </Box>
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

      {/* Modals & Portals */}
      {menuOpen &&
        menuPos &&
        createPortal(
          <Box
            ref={menuRef}
            position="fixed"
            style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="10px"
            boxShadow="0 8px 24px rgba(0,0,0,0.12)"
            zIndex={9999}
            minW="220px"
            py={2}
            px={2}
          >
            {[{ label: "Report an issue" }, { label: "Suggest a feature" }].map(
              (item) => (
                <Box
                  key={item.label}
                  px={4}
                  py={2.5}
                  borderRadius="8px"
                  cursor="pointer"
                  color="#7890A2"
                  _hover={{ bg: "#D2D9E4", color: "#000000" }}
                  onClick={() => handleAction(item.label)}
                >
                  <Text fontSize="14px" fontWeight={400}>
                    {item.label}
                  </Text>
                </Box>
              )
            )}
          </Box>,
          document.body
        )}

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
