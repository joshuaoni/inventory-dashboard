import type { ReactNode } from 'react';
import { SideBar } from './SideBar';
import { Navbar } from './Navbar';
import { Box, Flex } from '@chakra-ui/react';
import { NewProjectPopup } from './NewProjectPopup';
import { TransferOrderPopup } from './TransferOrderPopup';
import { DeletePopup } from './Personnels/DeletePopup';
import { UpdateRolePopup } from './Personnels/UpdateRolePopup';
import { AssignWorkstation } from './Personnels/AssignWorkstation';
import { StartJobPopup } from './Workstations/StartJobPopup';
import { SuccessPopupModal } from './SuccessPopupModal';
import { useProjectStore } from '../store';
import { usePersonnelStore } from '../store/personnelStore';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { isNewProjectOpen, isTransferOrderOpen, isStartJobPopupOpen } =
    useProjectStore();
  const {
    isDeletePopupOpen,
    isUpdateRolePopupOpen,
    isAssignWorkstationPopupOpen,
  } = usePersonnelStore();
  // Session restoration is now handled by AuthInitializer

  return (
    <Flex minH="100vh" className="bg-slate-900">
      {/* Sidebar */}
      <SideBar />

      {/* Main Content Area with Navbar */}
      <Box flex={1} display="flex" flexDirection="column" overflow="hidden">
        {/* Navbar */}
        <Navbar />

        {/* Main Content */}
        <Box flex={1} overflow="auto" bg="white">
          <Box className="p-8">{children}</Box>
        </Box>
      </Box>

      {/* Global Popups */}
      {isNewProjectOpen && <NewProjectPopup />}
      {isTransferOrderOpen && <TransferOrderPopup />}
      {isStartJobPopupOpen && <StartJobPopup />}
      {isDeletePopupOpen && <DeletePopup />}
      {isUpdateRolePopupOpen && <UpdateRolePopup />}
      {isAssignWorkstationPopupOpen && <AssignWorkstation />}
      <SuccessPopupModal />
    </Flex>
  );
}
