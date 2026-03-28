import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { SideBar } from './SideBar';
import { Navbar } from './Navbar';
import { Box, Flex } from '@chakra-ui/react';
import { SuccessPopupModal } from './SuccessPopupModal';
import { BugReportButton } from './BugReportButton';
import { useProjectStore } from '../store';
import { usePersonnelStore } from '../store/personnelStore';

interface LayoutProps {
  children: ReactNode;
}

const MOBILE_BREAKPOINT_QUERY = '(max-width: 47.99em)';

function lazyComponent<T extends ComponentType<object>>(
  loadModule: () => Promise<Record<string, T>>,
  exportName: string,
) {
  return lazy(async () => {
    const module = await loadModule();
    return { default: module[exportName] };
  });
}

const NewProjectPopup = lazyComponent(
  () => import('./NewProjectPopup'),
  'NewProjectPopup'
);
const TransferOrderPopup = lazyComponent(
  () => import('./TransferOrderPopup'),
  'TransferOrderPopup'
);
const DeletePopup = lazyComponent(
  () => import('./Personnels/DeletePopup'),
  'DeletePopup'
);
const UpdateRolePopup = lazyComponent(
  () => import('./Personnels/UpdateRolePopup'),
  'UpdateRolePopup'
);
const AssignWorkstation = lazyComponent(
  () => import('./Personnels/AssignWorkstation'),
  'AssignWorkstation'
);
const AssignTeamLead = lazyComponent(
  () => import('./Personnels/AssignTeamLead'),
  'AssignTeamLead'
);
const StartJobPopup = lazyComponent(
  () => import('./Workstations/StartJobPopup'),
  'StartJobPopup'
);

function getIsMobileViewport() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(MOBILE_BREAKPOINT_QUERY).matches;
}

export function Layout({ children }: LayoutProps) {
  const { isNewProjectOpen, isTransferOrderOpen, isStartJobPopupOpen } =
    useProjectStore();
  const {
    isDeletePopupOpen,
    isUpdateRolePopupOpen,
    isAssignWorkstationPopupOpen,
    isAssignTeamLeadPopupOpen,
  } = usePersonnelStore();
  // Session restoration is now handled by AuthInitializer
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(getIsMobileViewport);

  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_BREAKPOINT_QUERY);
    const handleViewportChange = (event: MediaQueryListEvent) => {
      setIsMobileViewport(event.matches);
      if (!event.matches) {
        setIsSidebarOpen(false);
      }
    };

    setIsMobileViewport(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleViewportChange);

    return () => {
      mediaQuery.removeEventListener('change', handleViewportChange);
    };
  }, []);

  return (
    <Flex minH="100vh" className="bg-slate-900">
      {/* Desktop Sidebar */}
      {!isMobileViewport && (
        <SideBar />
      )}

      {/* Mobile Sidebar Drawer */}
      {/* Backdrop only when open */}
      {isMobileViewport && isSidebarOpen && (
        <Box
          position="fixed"
          inset={0}
          bg="blackAlpha.400"
          zIndex={1400}
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
      {/* Sliding panel (always mounted on mobile so we can animate) */}
      {isMobileViewport && (
        <Box
          position="fixed"
          top={0}
          left={0}
          h="100vh"
          w="280px"
          bg="white"
          zIndex={1500}
          boxShadow="lg"
          transform={isSidebarOpen ? 'translateX(0)' : 'translateX(-100%)'}
          transition="transform 0.2s ease-out"
          pointerEvents={isSidebarOpen ? 'auto' : 'none'}
        >
          <SideBar isMobile />
        </Box>
      )}

      {/* Main Content Area with Navbar */}
      <Box
        flex={1}
        display="flex"
        flexDirection="column"
        overflow="hidden"
        ml={isMobileViewport ? 0 : '280px'} // match sidebar width so content doesn't sit under it on desktop
      >
        {/* Navbar (fixed in Navbar component) */}
        <Navbar onOpenSidebar={() => setIsSidebarOpen(true)} />

        {/* Main Content (padded down so it doesn't hide under navbar); max-width for smaller desktops */}
        <Box flex={1} overflow="auto" bg="white" pt="32px">
          <Box px={{ base: 3, sm: 4, lg: 6 }} py={{ base: 4, sm: 6 }} maxW={{ base: '100%', xl: '1600px' }} mx="auto">
            {children}
          </Box>
        </Box>
      </Box>

      {/* Global Popups */}
      <Suspense fallback={null}>
        {isNewProjectOpen && <NewProjectPopup />}
        {isTransferOrderOpen && <TransferOrderPopup />}
        {isStartJobPopupOpen && <StartJobPopup />}
        {isDeletePopupOpen && <DeletePopup />}
        {isUpdateRolePopupOpen && <UpdateRolePopup />}
        {isAssignWorkstationPopupOpen && <AssignWorkstation />}
        {isAssignTeamLeadPopupOpen && <AssignTeamLead />}
      </Suspense>
      <SuccessPopupModal />
      <BugReportButton />
    </Flex>
  );
}
