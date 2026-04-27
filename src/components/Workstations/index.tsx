import {
  Box,
  Flex,
  Grid,
  Text,
  useMediaQuery,
  Skeleton,
} from "@chakra-ui/react";
import { useSidebarStore } from "../../store/sidebarStore";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Workstation } from "./Workstation";
import { DesignWorkstation } from "./DesignWorkstation";
import {
  useWorkstationStore,
  useProjectStore,
  useAuthStore,
} from "../../store";
import {
  type WorkstationData,
  toWorkstationData,
} from "../../store/workstationStore";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { SearchIcon } from "../ui/icons/SearchIcon";
import { BreadCrumb } from "../ui/Breadcrumb";
import { WorkstationStats } from "./WorkstationStats";

const WorkstationCardSkeleton = () => (
  <Box
    border="1px solid #E4E7EC"
    borderRadius="xl"
    bg="white"
    px={5}
    py={4}
    w="100%"
    h="100%"
    display="flex"
    flexDirection="column"
    gap={3}>
    <Skeleton height="16px" width="60%" borderRadius="6px" mb={1} />
    <Box>
      <Skeleton height="14px" width="80%" borderRadius="4px" mb={2} />
      <Skeleton height="14px" width="70%" borderRadius="4px" mb={2} />
    </Box>
    <Box mt="auto" pt={3} borderTop="1px solid #E5E5E5">
      <Skeleton height="14px" width="40%" borderRadius="4px" mb={2} />
      <Skeleton height="14px" width="55%" borderRadius="4px" />
    </Box>
  </Box>
);

type DesignWorkstationListItem = WorkstationData & { isDesign: true };
type WorkstationListItem = WorkstationData | DesignWorkstationListItem;

export const Workstations = () => {
  const {
    workstations: workstationsRaw,
    fetchWorkstations,
    isLoadingWorkstations,
    hasFetchedWorkstations,
    workstationsError,
  } = useWorkstationStore();

  const workstations = useMemo(
    () => workstationsRaw.map((ws) => toWorkstationData(ws)),
    [workstationsRaw],
  );
  const { fetchProjects, projects } = useProjectStore();
  const { currentUserProfile } = useAuthStore();
  const token = useAuthStore((s) => s.token);

  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);
  const [isAtLeastSm] = useMediaQuery(["(min-width: 480px)"]);
  const [isAtLeastLg] = useMediaQuery(["(min-width: 992px)"]);
  const [isAtLeastXl] = useMediaQuery(["(min-width: 1440px)"]);
  const { isExpanded } = useSidebarStore();
  const workstationGridTemplateColumns = useMemo(() => {
    if (!isAtLeastSm) return "minmax(0, 1fr)";
    if (!isAtLeastLg) return "repeat(2, minmax(0, 1fr))";
    if (!isAtLeastXl && isExpanded) return "repeat(3, minmax(0, 1fr))";
    return "repeat(4, minmax(0, 1fr))";
  }, [isAtLeastSm, isAtLeastLg, isAtLeastXl, isExpanded]);

  // Redirect staff away from workstations overview page
  useEffect(() => {
    if (currentUserProfile?.role === "STAFF") {
      const assignedStations = currentUserProfile.stations || [];
      if (assignedStations.length > 0) {
        navigate(`/workstation/${assignedStations[0]._id}`, { replace: true });
      } else {
        navigate("/staff/no-workstation", { replace: true });
      }
    }
  }, [currentUserProfile, navigate]);

  // Load projects then workstations (workstations fetch includes aggregated activity for stats)
  useEffect(() => {
    if (currentUserProfile?.role !== "STAFF" && token) {
      const loadData = async () => {
        if (projects.length === 0) {
          await fetchProjects(token);
        }
        await fetchWorkstations(token);
      };
      loadData();
    }
  }, [
    fetchWorkstations,
    fetchProjects,
    currentUserProfile,
    token,
    projects.length,
  ]);

  if (workstationsError) {
    return (
      <Box p={5} bg="white" minH="100vh">
        <Text color="red.500">Error: {workstationsError}</Text>
      </Box>
    );
  }

  const normalizedSearch = search.trim().toLowerCase();

  const isDesignCategory = (category?: string) =>
    !!category && category.toLowerCase().includes("design");

  const designStations = workstations.filter((ws) =>
    isDesignCategory(ws.category),
  );
  const productionStations = workstations.filter(
    (ws) => !isDesignCategory(ws.category),
  );

  const applySearch = (list: WorkstationData[]): WorkstationData[] =>
    normalizedSearch.length === 0
      ? list
      : list.filter((ws) => {
          const name = ws.name?.toLowerCase() ?? "";
          const adminName = ws.adminName?.toLowerCase() ?? "";
          const adminRole = ws.adminRole?.toLowerCase() ?? "";
          return (
            name.includes(normalizedSearch) ||
            adminName.includes(normalizedSearch) ||
            adminRole.includes(normalizedSearch)
          );
        });

  const filteredDesignStations = applySearch(designStations);
  const filteredProductionStations = applySearch(productionStations);

  const designWorkstations: (WorkstationData & { isDesign: true })[] =
    filteredDesignStations.map((ws) => ({
      ...ws,
      isDesign: true as const,
    }));

  const allWorkstations: WorkstationListItem[] = [
    ...designWorkstations,
    ...filteredProductionStations,
  ];

  return (
    <Box maxW={{ base: "100%", xl: "1400px" }} w="100%">
      <BreadCrumb segments={[{ label: "Workstations" }]} />

      <WorkstationStats />
      <Box mb={8}>
        <Flex
          flexDirection={isMobile ? "column" : "row"}
          justifyContent="space-between"
          gap={4}>
          <Meta4ERPInputField
            icon={SearchIcon}
            type="text"
            width={isMobile ? "100%" : "340px"}
            placeholder="Search for workstation"
            border="1px solid #D2D9E4"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Flex>
      </Box>

      {isLoadingWorkstations || !hasFetchedWorkstations ? (
        <Grid
          mt={6}
          w="100%"
          templateColumns={workstationGridTemplateColumns}
          gap={{ base: 4, md: 5 }}
          alignItems="stretch">
          {Array.from({ length: 6 }).map((_, i) => (
            <Box key={i} minW={0} h="100%">
              <WorkstationCardSkeleton />
            </Box>
          ))}
        </Grid>
      ) : allWorkstations.length === 0 ? (
        <Text color="#4A5565" mt={8}>
          No workstations found.
        </Text>
      ) : (
        <Grid
          mt={6}
          w="100%"
          templateColumns={workstationGridTemplateColumns}
          gap={{ base: 4, md: 5 }}
          alignItems="stretch">
          {allWorkstations.map((ws) => (
            <Box key={ws.id} minW={0} h="100%">
              {"isDesign" in ws && ws.isDesign ? (
                <DesignWorkstation
                  workstation={ws as WorkstationData & { isDesign: true }}
                />
              ) : (
                <Workstation workstation={ws as WorkstationData} />
              )}
            </Box>
          ))}
        </Grid>
      )}
    </Box>
  );
};
