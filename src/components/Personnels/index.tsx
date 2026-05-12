import { useEffect, useMemo, useState } from "react";
import { Box, Checkbox, Flex, Text, useMediaQuery, Portal, Span } from "@chakra-ui/react";
import { ChevronDown } from "lucide-react";
import { BreadCrumb } from "../ui/Breadcrumb";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { SearchIcon } from "../ui/icons/SearchIcon";
import {
  Meta4ERPTable,
  type TableColumn,
  type TableAction,
} from "../ui/Meta4ERPTable";
import { LoadingScreen } from "../LoadingScreen";
import { usePersonnelStore, type Personnel } from "../../store/personnelStore";
import { useAuthStore } from "../../store/authStore";
import { PersonnelActionsMenu } from "./PersonnelActionsMenu";
import { Filter } from "../ui";
import { PersonnelFilter, type PersonnelFilters } from "./Filter";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import { BulkActionsMenu } from "./BulkActionsMenu";
import expandIcon from "../../assets/icons/expand-icon.svg";
import actionsIcon from "../../assets/icons/actions-icon.svg";

const TeamLeadBadge = () => (
  <Box
    as="span"
    px={2}
    py={0.5}
    borderRadius="999px"
    bg="#D0E4FF"
    fontSize="12px"
    color="#1652C0"
    fontWeight={600}
  >
    Lead
  </Box>
);

const formatStatus = (status: string) =>
  status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();

const AllWorkstationsModal = ({
  personnel,
  onClose,
}: {
  personnel: Personnel;
  onClose: () => void;
}) => (
  <Portal>
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="rgba(0,0,0,0.35)"
      zIndex={10000}
      display="flex"
      alignItems="center"
      justifyContent="center"
      p={4}
      overflowY="auto"
      onClick={onClose}
    >
      <Box
        bg="white"
        borderRadius="12px"
        p={6}
        maxW={{ base: "calc(100vw - 32px)", sm: "400px" }}
        w="100%"
        maxH="min(70vh, 480px)"
        display="flex"
        flexDirection="column"
        boxShadow="0 8px 30px rgba(0,0,0,0.15)"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
        my="auto"
      >
        <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
          All workstations
        </Text>
        <Text fontSize="13px" color="#4A5565" mb={4}>
          {personnel.name}
        </Text>
        <Box flex="1" minH={0} overflowY="auto" pr={1}>
          <Flex direction="column" gap={2}>
            {personnel.workstations.map((ws) => (
              <Box
                key={ws}
                px={3}
                py={2.5}
                bg="#F8FAFC"
                borderRadius="8px"
                border="1px solid #E2E8F0"
              >
                <Text fontSize="sm" fontWeight={600} color="#101828">
                  {ws}
                </Text>
              </Box>
            ))}
          </Flex>
        </Box>
      </Box>
    </Box>
  </Portal>
);

const getColumns = (
  teamLeadIds?: Set<string>,
  onExpandWorkstations?: (personnel: Personnel) => void,
): TableColumn<Personnel>[] => [
  {
    key: "name",
    label: "Employee Name",
    render: (item) => {
      const isTeamLead = teamLeadIds?.has(item.id) ?? false;
      return (
        <Flex alignItems="center" gap={2} flexWrap="wrap">
          <Text>{item.name}</Text>

          {isTeamLead && <TeamLeadBadge />}
        </Flex>
      );
    },
  },
  {
    key: "email",
    label: "Email",
  },
  {
    key: "role",
    label: "Role",
    render: (item) => <Text>{formatStatus(item?.role || "-")}</Text>,
  },
  {
    key: "workstations",
    label: "Workstations",
    cellProps: {
      overflow: "visible",
      whiteSpace: "normal",
      verticalAlign: "middle",
    },
    render: (item) => {
      const visible = item.workstations.slice(0, 2);
      return (
        <Flex
          align="center"
          gap={1.5}
          w="100%"
          flexWrap="wrap"
          overflow="visible"
        >
          <Flex gap={2} flexWrap="wrap" flex="1" minW={0}>
            {visible.map((ws) => (
              <Box
                key={ws}
                as="span"
                px={2}
                py={1}
                borderRadius="8px"
                bg="#E7EBF0"
                color="#223E58"
                fontSize="14px"
                fontWeight={500}
              >
                {ws}
              </Box>
            ))}
          </Flex>
          {onExpandWorkstations && item.workstations.length > 0 && (
            <button
              type="button"
              aria-label="View all workstations"
              title="View all workstations"
              style={{
                flexShrink: 0,
                padding: 4,
                lineHeight: 0,
                borderRadius: 6,
                background: "transparent",
                border: "none",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "#F1F5F9";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
              }}
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                onExpandWorkstations(item);
              }}
            >
              <img
                src={expandIcon}
                alt=""
                width={18}
                height={18}
                style={{ display: "block" }}
              />
            </button>
          )}
        </Flex>
      );
    },
  },
];

export const Personnels = () => {
  const { personnels, fetchPersonnels, isLoadingPersonnels, personnelsError } =
    usePersonnelStore();
  const token = useAuthStore((s) => s.token);
  const currentUserProfile = useAuthStore((s) => s.currentUserProfile);
  const currentUserId = currentUserProfile?.id;
  const [search, setSearch] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<PersonnelFilters>({
    role: "",
    workstation: "",
  });
  const [selectedPersonnelIds, setSelectedPersonnelIds] = useState<string[]>(
    [],
  );
  const [expandedPersonnel, setExpandedPersonnel] = useState<Personnel | null>(
    null,
  );
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);
  const [mobilePage, setMobilePage] = useState(1);
  const MOBILE_PAGE_SIZE = 10;
  useEffect(() => { setMobilePage(1); }, [search, appliedFilters]);

  const teamLeadIds = useMemo(() => {
    const ids = new Set<string>();
    personnels.forEach((p) => {
      if (p.isTeamLead) ids.add(p.id);
    });
    return ids;
  }, [personnels]);

  useEffect(() => {
    if (token) fetchPersonnels(token);
  }, [fetchPersonnels, token]);

  const handleSelectionChange = (selectedIds: string[]) => {
    setSelectedPersonnelIds(selectedIds);
  };

  const actions: TableAction<Personnel>[] = [
    {
      icon: null, // Will be rendered by the table with popover
      onClick: () => {}, // No-op, handled by popover
      tooltip: "Actions",
      render: (item) => (
        <PersonnelActionsMenu
          personnel={item}
          trigger={
            <img
              src={actionsIcon}
              alt=""
              width={20}
              height={20}
              style={{ display: "block", cursor: "pointer" }}
            />
          }
        />
      ),
    },
  ];

  if (isLoadingPersonnels) {
    return <LoadingScreen message="Loading personnels..." />;
  }

  if (personnelsError) {
    return (
      <Box>
        <Text color="red.500" mb={4}>
          Error: {personnelsError}
        </Text>
      </Box>
    );
  }

  const normalizedSearch = search.trim().toLowerCase();
  const filteredPersonnels = personnels.filter((p) => {
    if (normalizedSearch) {
      const name = p.name?.toLowerCase() ?? "";
      const email = p.email?.toLowerCase() ?? "";
      const role = p.role?.toLowerCase() ?? "";
      const workstationsText = p.workstations.join(" ").toLowerCase();
      const matchesSearch =
        name.includes(normalizedSearch) ||
        email.includes(normalizedSearch) ||
        role.includes(normalizedSearch) ||
        workstationsText.includes(normalizedSearch);
      if (!matchesSearch) return false;
    }
    if (appliedFilters.role && p.role !== appliedFilters.role) return false;
    if (
      appliedFilters.workstation &&
      !p.workstations.includes(appliedFilters.workstation)
    )
      return false;
    return true;
  });

  const displayPersonnels = [...filteredPersonnels].sort((a, b) => {
    if (!currentUserId) return 0;
    const aIsYou = a.id === currentUserId;
    const bIsYou = b.id === currentUserId;
    if (aIsYou === bIsYou) return 0;
    return aIsYou ? -1 : 1;
  });

  return (
    <Box>
      <Flex display={{ base: "none", md: "flex" }} mb="24px">
        <BreadCrumb segments={[{ label: "Personnel Overview" }]} />
      </Flex>
      <Text
        fontSize={{ base: "20px", md: "28px" }}
        pt={{ base: "20px", md: "0" }}
        fontWeight={600}
        color="#102A3C"
        mb={{ base: "25px", md: "24px" }}
      >
        Personnel Overview
      </Text>

      <Flex
        direction={{ base: "column", md: "row" }}
        justifyContent={{ base: "start", md: "space-between" }}
        gap={{ base: 3, md: 0 }}
        mb={{ base: "25px", md: "24px" }}
      >
        {/* Top row: input + filter */}
        <Flex align="center" gap="8px">
          <Meta4ERPInputField
            placeholder="Search using employee name"
            icon={SearchIcon}
            value={search}
            border="1px solid #D2D9E4"
            onChange={(e) => setSearch(e.target.value)}
            width={{ base: "100%", md: "360px" }}
          />

          <Box position="relative">
            <Filter onClick={() => setIsFilterOpen(true)} />
          </Box>
        </Flex>

        <Flex
          alignItems={"center"}
          gap={4}
          width={{ base: "100%", md: "auto" }}
        >
          <Text fontSize="14px" flex="1" color="#5E7490" fontWeight={500}>
            {selectedPersonnelIds.length} out of {displayPersonnels.length}
          </Text>
          <BulkActionsMenu
            selectedIds={selectedPersonnelIds}
            trigger={
              <Meta4ERPButton
                bg={selectedPersonnelIds.length > 0 ? "#111723" : "#8C9BB0"}
                color={"white"}
                cursor={
                  selectedPersonnelIds.length > 0 ? "pointer" : "not-allowed"
                }
                _hover={{
                  bg: selectedPersonnelIds.length > 0 ? "#1e2a3a" : "#E2E8F0",
                }}
              >
                Bulk Action
                <ChevronDown size={16} style={{ marginLeft: 4 }} />
              </Meta4ERPButton>
            }
          />
        </Flex>
      </Flex>

      <Box overflowX={isMobile ? undefined : "auto"}>
        {isMobile ? (
          <>
          {(() => {
            const pageItems = displayPersonnels.slice((mobilePage - 1) * MOBILE_PAGE_SIZE, mobilePage * MOBILE_PAGE_SIZE);
            const pageIds = pageItems.map((p) => p.id);
            const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedPersonnelIds.includes(id));
            const toggleAll = () => {
              if (allPageSelected) {
                setSelectedPersonnelIds((prev) => prev.filter((id) => !pageIds.includes(id)));
              } else {
                setSelectedPersonnelIds((prev) => [...new Set([...prev, ...pageIds])]);
              }
            };
            const toggleOne = (id: string) => {
              setSelectedPersonnelIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
              );
            };
            return (
              <>
              <Flex align="center" gap={2} mb={2} px={1}>
                <Checkbox.Root
                  checked={allPageSelected}
                  onCheckedChange={toggleAll}
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control borderRadius="4px" />
                </Checkbox.Root>
                <Text fontSize="13px" color="#5E7490" fontWeight={500}>
                  {allPageSelected ? "Deselect all" : "Select all"}
                </Text>
              </Flex>
          <Flex flexDirection="column" gap={3}>
            {pageItems.map((item) => {
              const isYou = !!currentUserId && item.id === currentUserId;
              // const isAdmin = item.role === "ADMIN";
              const isTeamLead = teamLeadIds.has(item.id);
              const isSelected = selectedPersonnelIds.includes(item.id);
              return (
                <Box
                  key={item.id}
                  border={isSelected ? "1px solid #0C5696" : "1px solid #E4E7EC"}
                  borderRadius="xl"
                  p={4}
                  boxShadow="sm"
                  bg={isSelected ? "#F0F6FF" : "white"}
                >
                  <Checkbox.Root
                    checked={isSelected}
                    onCheckedChange={() => toggleOne(item.id)}
                    mb={3}
                  >
                    <Checkbox.HiddenInput />
                    <Checkbox.Control borderRadius="4px" />
                  </Checkbox.Root>
                  <Flex
                    justifyContent="space-between"
                    alignItems="flex-start"
                    gap={2}
                  >
                    <Box flex={1} minW={0}>
                      <Flex direction="column" gap={2} flexWrap="wrap" mb={1}>
                        <Flex gap={2} flexWrap="wrap">
                          {isTeamLead && (
                            <Box
                              as="span"
                              px={2}
                              py={0.5}
                              borderRadius="999px"
                              bg="#FEF3C7"
                              color="#92400E"
                              fontSize="11px"
                              fontWeight={600}
                            >
                              Team Lead
                            </Box>
                          )}
                          {isYou && (
                            <Box
                              as="span"
                              px={2}
                              py={0.5}
                              borderRadius="999px"
                              bg="#ECFDF3"
                              color="#027A48"
                              fontSize="11px"
                              fontWeight={600}
                            >
                              You
                            </Box>
                          )}
                        </Flex>
                        <Text
                          fontSize="16px"
                          mb="10px"
                          fontWeight={600}
                          color="#111723"
                        >
                          {item.name}
                        </Text>
                      </Flex>
                      <Flex gap={4} rowGap={1} mb={2} flexWrap="wrap">
                        <Text
                          fontSize="14px"
                          color="#4A5565"
                          lineClamp={1}
                          title={item.email}
                        >
                          <Span opacity="80%">Email:</Span> {item.email}
                        </Text>
                        <Text
                          fontSize="14px"
                          color="#4A5565"
                          lineClamp={1}
                          title={item.email}
                        >
                          <Span opacity="80%">Role:</Span>{" "}
                          <Span textTransform="capitalize">
                            {formatStatus(item?.role || "—")}
                          </Span>
                        </Text>
                      </Flex>
                      <Flex flexWrap="wrap" gap={2} align="center">
                        <Text fontSize="14px" color="#4A5565">
                          <Span opacity="80%">Workstation:</Span>{" "}
                        </Text>
                        {item.workstations.slice(0, 2).map((ws) => (
                          <Box
                            key={ws}
                            as="span"
                            px={2}
                            py={1}
                            borderRadius="8px"
                            bg="#E7EBF0"
                            color="#101828"
                            fontSize="xs"
                            fontWeight={500}
                          >
                            {ws}
                          </Box>
                        ))}
                        {item.workstations.length > 0 && (
                          <button
                            type="button"
                            aria-label="View all workstations"
                            title="View all workstations"
                            style={{
                              padding: 4,
                              lineHeight: 0,
                              borderRadius: 6,
                              background: "transparent",
                              border: "none",
                              cursor: "pointer",
                              flexShrink: 0,
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedPersonnel(item);
                            }}
                          >
                            <img src={expandIcon} alt="" width={18} height={18} style={{ display: "block" }} />
                          </button>
                        )}
                      </Flex>
                    </Box>
                    <PersonnelActionsMenu
                      personnel={item}
                      trigger={
                        <img
                          src={actionsIcon}
                          alt=""
                          width={20}
                          height={20}
                          style={{ display: "block", cursor: "pointer" }}
                        />
                      }
                    />
                  </Flex>
                </Box>
              );
            })}
          </Flex>
          </>
            );
          })()}
          {displayPersonnels.length > MOBILE_PAGE_SIZE && (() => {
            const totalPages = Math.ceil(displayPersonnels.length / MOBILE_PAGE_SIZE);
            return (
              <Flex align="center" justify="center" gap={2} mt={4} mb={2} flexWrap="wrap">
                <Box
                  as="button"
                  px={3} py={1.5}
                  borderRadius="8px"
                  border="1px solid #D1D5DC"
                  fontSize="13px"
                  color={mobilePage === 1 ? "#9AA5B4" : "#111723"}
                  cursor={mobilePage === 1 ? "not-allowed" : "pointer"}
                  bg="white"
                  aria-disabled={mobilePage === 1}
                  onClick={() => setMobilePage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Box>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Box
                    key={p}
                    as="button"
                    px={3} py={1.5}
                    borderRadius="8px"
                    border={mobilePage === p ? "1px solid #0C5696" : "1px solid #E2E8F0"}
                    fontSize="13px"
                    fontWeight={mobilePage === p ? 600 : 400}
                    color={mobilePage === p ? "#102A3C" : "#5E7490"}
                    bg="white"
                    cursor="pointer"
                    onClick={() => setMobilePage(p)}
                  >
                    {p}
                  </Box>
                ))}
                <Box
                  as="button"
                  px={3} py={1.5}
                  borderRadius="8px"
                  border="1px solid #D1D5DC"
                  fontSize="13px"
                  color={mobilePage === totalPages ? "#9AA5B4" : "#111723"}
                  cursor={mobilePage === totalPages ? "not-allowed" : "pointer"}
                  bg="white"
                  aria-disabled={mobilePage === totalPages}
                  onClick={() => setMobilePage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Box>
              </Flex>
            );
          })()}
          </>
        ) : (
          <Meta4ERPTable
            data={displayPersonnels}
            columns={getColumns(teamLeadIds, setExpandedPersonnel)}
            showCheckboxes={true}
            onSelectionChange={handleSelectionChange}
            actions={actions}
            pageSize={10}
            onRowClick={() => {}}
          />
        )}
      </Box>

      {expandedPersonnel && (
        <AllWorkstationsModal
          personnel={expandedPersonnel}
          onClose={() => setExpandedPersonnel(null)}
        />
      )}

      <PersonnelFilter
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={setAppliedFilters}
        currentFilters={appliedFilters}
      />
    </Box>
  );
};
