import type { ReactNode } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { ChevronDown } from "lucide-react";
import { Meta4ERPInputField } from "../../ui/Meta4ERPInputField";
import { Meta4ERPButton } from "../../ui/Meta4ERPButton";
import { SearchIcon } from "../../ui/icons/SearchIcon";
import { Filter } from "../../ui";
import { ProjectBulkActionsMenu } from "../ProjectBulkActionsMenu";
import { LoadingScreen } from "../../LoadingScreen";

interface TabContentProps {
  projectCount: number;
  selectedProjectIds: string[];
  isLoadingProjects: boolean;
  projectsError: string | null;
  search: string;
  onSearchChange: (v: string) => void;
  isMobile: boolean;
  onOpenFilter: () => void;
  renderTable: () => ReactNode;
  searchPlaceholder?: string;
}

export function TabContent({
  projectCount,
  selectedProjectIds,
  isLoadingProjects,
  projectsError,
  search,
  onSearchChange,
  isMobile,
  onOpenFilter,
  renderTable,
  searchPlaceholder = "Search for project using project name",
}: TabContentProps) {
  if (isLoadingProjects) {
    return <LoadingScreen message="Loading projects..." />;
  }

  if (projectsError) {
    return (
      <Box>
        <Text color="red.500" mb={4}>
          Error: {projectsError}
        </Text>
      </Box>
    );
  }

  return (
    <Box>
      {projectCount > 0 && (
        <Box pt={5}>
          <Flex
            flexDirection={isMobile ? "column" : "row"}
            justifyContent="space-between"
            alignItems={isMobile ? "stretch" : "flex-start"}
            gap={4}>
            <Flex
              gap={2}
              alignItems="center"
              flex={isMobile ? undefined : 1}
              maxW={isMobile ? undefined : "460px"}
              w={isMobile ? "100%" : undefined}>
              <Box flex={1}>
                <Meta4ERPInputField
                  icon={SearchIcon}
                  type="text"
                  placeholder={searchPlaceholder}
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  width="100%"
                />
              </Box>
              <Filter onClick={onOpenFilter} />
            </Flex>

            <Flex alignItems="center" gap={4}>
              <Text fontSize="14px" color="#5E7490" fontWeight={500}>
                {selectedProjectIds.length} out of {projectCount}
              </Text>
              <ProjectBulkActionsMenu
                selectedIds={selectedProjectIds}
                trigger={
                  <Meta4ERPButton
                    bg={selectedProjectIds.length > 0 ? "#111723" : "#8C9BB0"}
                    color="white"
                    cursor={
                      selectedProjectIds.length > 0 ? "pointer" : "not-allowed"
                    }
                    _hover={{
                      bg:
                        selectedProjectIds.length > 0 ? "#1e2a3a" : "#8C9BB0",
                    }}>
                    Bulk Action
                    <ChevronDown size={16} style={{ marginLeft: 4 }} />
                  </Meta4ERPButton>
                }
              />
            </Flex>
          </Flex>
        </Box>
      )}

      <Box mt={{ base: 5, md: 7 }}>{renderTable()}</Box>
    </Box>
  );
}
