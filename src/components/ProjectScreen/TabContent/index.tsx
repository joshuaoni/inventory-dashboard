import type { ReactNode } from "react";
import { useState } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { ChevronDown } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Meta4ERPInputField } from "../../ui/Meta4ERPInputField";
import { Meta4ERPButton } from "../../ui/Meta4ERPButton";
import { ConfirmActionModal } from "../../ui/ConfirmActionModal";
import { SearchIcon } from "../../ui/icons/SearchIcon";
import { Filter } from "../../ui";
import { ProjectBulkActionsMenu } from "../ProjectBulkActionsMenu";
import { usePageLoading } from "../../../hooks/usePageLoading";
import { useProjectStore } from "../../../store";
import { useAuthStore } from "../../../store/authStore";
import { archiveProject } from "../../../api/projects";
import { Meta4Loader } from "../../ui/Meta4Loader";

interface TabContentProps {
  projectCount: number;
  selectedProjectIds: string[];
  onClearSelection: () => void;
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
  onClearSelection,
  isLoadingProjects,
  projectsError,
  search,
  onSearchChange,
  isMobile,
  onOpenFilter,
  renderTable,
  searchPlaceholder = "Search for project using project name",
}: TabContentProps) {
  const { deleteProjects, fetchProjects, openSuccessPopup, openErrorPopup } = useProjectStore();
  const { token, currentUserProfile } = useAuthStore();
  const queryClient = useQueryClient();
  const isAdmin = currentUserProfile?.role === "ADMIN";
  const isAdminOrManager = isAdmin || currentUserProfile?.role === "MANAGER";
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isBulkArchiving, setIsBulkArchiving] = useState(false);

  const handleBulkDelete = async () => {
    setIsBulkDeleting(true);
    try {
      await deleteProjects(selectedProjectIds, token ?? undefined);
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      await fetchProjects(token ?? undefined);
      onClearSelection();
      openSuccessPopup("Projects deleted.", `${selectedProjectIds.length} project(s) deleted successfully.`);
      setShowDeleteConfirm(false);
    } catch (err) {
      openErrorPopup("Delete failed", err instanceof Error ? err.message : "Could not delete projects. Please try again.");
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const handleBulkArchive = async () => {
    setIsBulkArchiving(true);
    try {
      await Promise.all(selectedProjectIds.map((id) => archiveProject(id, token ?? undefined)));
      queryClient.invalidateQueries({ queryKey: ["projectsByStation"] });
      queryClient.invalidateQueries({ queryKey: ["projects-all"] });
      await fetchProjects(token ?? undefined);
      onClearSelection();
      openSuccessPopup("Projects archived.", `${selectedProjectIds.length} project(s) archived successfully.`);
      setShowArchiveConfirm(false);
    } catch (err) {
      openErrorPopup("Archive failed", err instanceof Error ? err.message : "Could not archive projects. Please try again.");
    } finally {
      setIsBulkArchiving(false);
    }
  };

  usePageLoading(isLoadingProjects);
  if (isLoadingProjects) {
    return (
      <Flex minH="60vh" align="center" justify="center">
        <Meta4Loader size={60} />
      </Flex>
    );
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
                onDelete={isAdmin && selectedProjectIds.length > 0 ? () => setShowDeleteConfirm(true) : undefined}
                onArchive={isAdminOrManager && selectedProjectIds.length > 0 ? () => setShowArchiveConfirm(true) : undefined}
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

      {showDeleteConfirm && (
        <ConfirmActionModal
          variant="delete"
          description={`Are you sure you want to delete ${selectedProjectIds.length} project(s)? This action cannot be undone.`}
          onConfirm={handleBulkDelete}
          onClose={() => setShowDeleteConfirm(false)}
          loading={isBulkDeleting}
        />
      )}

      {showArchiveConfirm && (
        <ConfirmActionModal
          variant="archive"
          description={`Are you sure you want to archive ${selectedProjectIds.length} project(s)?`}
          onConfirm={handleBulkArchive}
          onClose={() => setShowArchiveConfirm(false)}
          loading={isBulkArchiving}
        />
      )}
    </Box>
  );
}
