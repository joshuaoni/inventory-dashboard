import type { ReactNode } from "react";
import { useState } from "react";
import { SideBar } from "./SideBar";
import { NewNavBar } from "./NewNavBar";
import { Box, Flex } from "@chakra-ui/react";
import { XCircle } from "lucide-react";
import { NewProjectPopup } from "./NewProjectPopup";
import { TransferOrderPopup } from "./TransferOrderPopup";
import { DeletePopup } from "./Personnels/DeletePopup";
import { UpdateRolePopup } from "./Personnels/UpdateRolePopup";
import { AssignWorkstation } from "./Personnels/AssignWorkstation";
import { AssignTeamLead } from "./Personnels/AssignTeamLead";
import { UnassignTeamLead } from "./Personnels/UnassignTeamLead";
import { BulkDeletePopup } from "./Personnels/BulkDeletePopup";
import { BulkUpdateRolePopup } from "./Personnels/BulkUpdateRolePopup";
import { StartJobPopup } from "./Workstations/StartJobPopup";
import { SuccessPopupModal } from "./SuccessPopupModal";
import { ErrorPopupModal } from "./ErrorPopupModal";
// import { BugReportButton } from "./BugReportButton";
import { useProjectStore } from "../store";
import { usePersonnelStore } from "../store/personnelStore";
import { EditProjectModal } from "./ProjectScreen/EditProjectModal";
import {
  CollapsibleSideBar,
  ICON_RAIL_W,
  TOTAL_SIDEBAR_W,
} from "./CollapsibleSideBar";
import { StaffSideBar, STAFF_SIDEBAR_W } from "./StaffSideBar";
import { useSidebarStore } from "../store/sidebarStore";
import { useAuthStore } from "../store/authStore";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const {
    isNewProjectOpen,
    isTransferOrderOpen,
    isStartJobPopupOpen,
    editProjectModalProject,
    editProjectOnAfterSave,
    closeEditProjectModal,
  } = useProjectStore();
  const {
    isDeletePopupOpen,
    isUpdateRolePopupOpen,
    isAssignWorkstationPopupOpen,
    isAssignTeamLeadPopupOpen,
    isUnassignTeamLeadPopupOpen,
  } = usePersonnelStore();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { isExpanded } = useSidebarStore();
  const { currentUserProfile } = useAuthStore();

  const isStaff = currentUserProfile?.role === "STAFF";
  const sidebarMl = isStaff
    ? STAFF_SIDEBAR_W
    : isExpanded
      ? TOTAL_SIDEBAR_W
      : ICON_RAIL_W;

  return (
    <Flex minH="100vh" className="bg-slate-900">
      {/* Desktop Sidebar */}
      <Box display={{ base: "none", md: "block" }}>
        {isStaff ? <StaffSideBar /> : <CollapsibleSideBar />}
      </Box>

      {/* Mobile Sidebar Drawer */}
      {isSidebarOpen && (
        <Box
          position="fixed"
          inset={0}
          bg="blackAlpha.400"
          zIndex={1400}
          display={{ base: "block", md: "none" }}
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      <Box
        position="fixed"
        top={0}
        left={0}
        h="100vh"
        w="280px"
        bg="white"
        zIndex={1500}
        boxShadow="lg"
        display={{ base: "block", md: "none" }}
        transform={isSidebarOpen ? "translateX(0)" : "translateX(-100%)"}
        transition="transform 0.2s ease-out"
        pointerEvents={isSidebarOpen ? "auto" : "none"}>
        <Box
          as="button"
          position="absolute"
          top={3}
          right={3}
          zIndex={1}
          cursor="pointer"
          color="#E07070"
          _hover={{ color: "#C55" }}
          lineHeight={0}
          bg="transparent"
          border="none"
          p={0}
          onClick={() => setIsSidebarOpen(false)}
        >
          <XCircle size={24} />
        </Box>
        {isStaff ? <StaffSideBar /> : <SideBar isMobile />}
      </Box>

      {/* Main Content Area with Navbar */}
      <Box
        flex={1}
        display="flex"
        flexDirection="column"
        overflow="hidden"
        ml={{ base: 0, md: sidebarMl }}
        style={{ transition: isStaff ? undefined : "margin-left 0.25s ease" }}>
        {/* Navbar */}
        <NewNavBar
          onOpenSidebar={() => setIsSidebarOpen(true)}
          leftOffset={isStaff ? STAFF_SIDEBAR_W : undefined}
        />

        {/* Main Content (padded down so it doesn't hide under navbar) */}
        <Box
          flex={1}
          overflow="auto"
          bg="white"
          pt="56px"
          style={{
            colorScheme: "light",
            "--chakra-colors-border": "#E5E5E5",
          } as React.CSSProperties}>
          {children}
        </Box>
      </Box>

      {/* Global Popups */}
      {isNewProjectOpen && <NewProjectPopup />}
      {isTransferOrderOpen && <TransferOrderPopup />}
      {isStartJobPopupOpen && <StartJobPopup />}
      {isDeletePopupOpen && <DeletePopup />}
      {isUpdateRolePopupOpen && <UpdateRolePopup />}
      {isAssignWorkstationPopupOpen && <AssignWorkstation />}
      {isAssignTeamLeadPopupOpen && <AssignTeamLead />}
      {isUnassignTeamLeadPopupOpen && <UnassignTeamLead />}
      <BulkDeletePopup />
      <BulkUpdateRolePopup />
      <SuccessPopupModal />
      <ErrorPopupModal />
      {editProjectModalProject && (
        <EditProjectModal
          project={editProjectModalProject}
          onClose={closeEditProjectModal}
          onAfterSave={editProjectOnAfterSave ?? undefined}
        />
      )}
      {/* <BugReportButton /> */}
    </Flex>
  );
}
