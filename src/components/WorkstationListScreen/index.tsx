import { Box, Text } from "@chakra-ui/react";
import { useWorkstationListScreen } from "./useWorkstationListScreen";
import { WorkstationListHeader } from "./Header";
import { WorkstationStats } from "./Stats";
import { WorkstationGrid } from "./Grid";

export function WorkstationListScreen() {
  const {
    allWorkstations,
    search,
    setSearch,
    filter,
    setFilter,
    isLoadingWorkstations,
    hasFetchedWorkstations,
    workstationsError,
    gridTemplateColumns,
  } = useWorkstationListScreen();

  if (workstationsError) {
    return (
      <Box p={5} bg="white" minH="100vh">
        <Text color="red.500">Error: {workstationsError}</Text>
      </Box>
    );
  }

  return (
    <Box maxW={{ base: "100%", xl: "1400px" }} w="100%">
      <WorkstationStats />
      <WorkstationListHeader
        search={search}
        onSearchChange={setSearch}
        filter={filter}
        onFilterChange={setFilter}
      />
      <WorkstationGrid
        workstations={allWorkstations}
        isLoading={isLoadingWorkstations || !hasFetchedWorkstations}
        gridTemplateColumns={gridTemplateColumns}
      />
    </Box>
  );
}
