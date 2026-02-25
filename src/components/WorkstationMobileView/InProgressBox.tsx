import { useState } from 'react';
import {
  Box,
  Button,
  Flex,
  Image,
  Text,
  Textarea,
  Portal,
} from '@chakra-ui/react';
import type { Project } from '../../store/projectStore';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { requestPauseProject, approvePauseProject } from '../../api/projects';
import pauseIcon from '../../assets/icons/pause-icon1.svg';

interface InProgressBoxProps {
  project: Project;
  workstationId?: string;
}

export const InProgressBox = ({
  project,
  workstationId,
}: InProgressBoxProps) => {
  const {
    setProjectForTransfer,
    openTransferOrder,
    fetchProjects,
    openSuccessPopup,
  } = useProjectStore();
  const { currentUserProfile, token } = useAuthStore();

  const role = currentUserProfile?.role;
  const isAdminOrManager = role === 'ADMIN' || role === 'MANAGER';
  const isTeamLead =
    role === 'STAFF' && (currentUserProfile?.leadingStations?.length ?? 0) > 0;
  const canPause = isAdminOrManager || isTeamLead;

  const [showPauseModal, setShowPauseModal] = useState(false);
  const [pauseReason, setPauseReason] = useState('');
  const [isPausing, setIsPausing] = useState(false);
  const [pauseError, setPauseError] = useState('');

  const handlePause = async () => {
    if (!workstationId) return;
    setIsPausing(true);
    setPauseError('');
    try {
      const t = token ?? undefined;
      await requestPauseProject(
        project.id,
        workstationId,
        pauseReason || undefined,
        t
      );
      if (isAdminOrManager) {
        await approvePauseProject(project.id, t);
      }
      setShowPauseModal(false);
      setPauseReason('');
      fetchProjects(t);
      openSuccessPopup(
        isAdminOrManager
          ? 'Project paused successfully.'
          : 'Pause request submitted for approval.'
      );
    } catch (err: unknown) {
      setPauseError(
        err instanceof Error ? err.message : 'Failed to pause project'
      );
    } finally {
      setIsPausing(false);
    }
  };

  return (
    <>
      <Box
        bg="#F8F8F8"
        border="1px solid #E5E5E5"
        borderRadius="xl"
        overflow="hidden"
        p={0}
        mb={4}
        boxShadow="md"
      >
        <Box p={4}>
          <Flex justifyContent="space-between" alignItems="center">
            <Text fontSize="18px" fontWeight={400} color="#111723">
              {project.name}
            </Text>
            {canPause && (
              <Box cursor="pointer" onClick={() => setShowPauseModal(true)}>
                <Image src={pauseIcon} alt="pause" w="20px" h="20px" />
              </Box>
            )}
          </Flex>
        </Box>
        <Box bg="white" p={4} spaceY={3}>
          <Text fontSize="14px" color="#0F2A39">
            In progress at this workstation
          </Text>
          <Text color="#808080" fontSize="14px">
            Project ID: {project.idTag}
          </Text>
          <Text color="#091A23" fontSize="14px">
            Quantity: {project.quantity}
          </Text>
          <Flex gap={3}>
            <Button
              flex={1}
              bg="#111723"
              borderRadius="8px"
              onClick={() => {
                setProjectForTransfer(project);
                openTransferOrder();
              }}
            >
              Transfer
            </Button>
            {canPause && (
              <Button
                flex={1}
                bg="white"
                color="#111723"
                border="1px solid #111723"
                borderRadius="8px"
                _hover={{ bg: '#F8F8F8' }}
                onClick={() => setShowPauseModal(true)}
              >
                {isAdminOrManager ? 'Pause' : 'Request Pause'}
              </Button>
            )}
          </Flex>
        </Box>
      </Box>

      {showPauseModal && (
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
            onClick={() => setShowPauseModal(false)}
          >
            <Box
              bg="white"
              borderRadius="12px"
              p={5}
              maxW="92%"
              w="100%"
              boxShadow="0 8px 30px rgba(0,0,0,0.15)"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
            >
              <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
                {isAdminOrManager ? 'Pause Project' : 'Request Pause'}
              </Text>
              <Text fontSize="13px" color="#4A5565" mb={4}>
                {isAdminOrManager
                  ? `This will immediately pause ${project.name}.`
                  : `Request to pause ${project.name}. An admin or manager must approve.`}
              </Text>
              <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
                Reason (optional)
              </Text>
              <Textarea
                value={pauseReason}
                onChange={(e) => setPauseReason(e.target.value)}
                placeholder="Why should this project be paused?"
                fontSize="13px"
                borderColor="#E2E8F0"
                rows={3}
                mb={3}
              />
              {pauseError && (
                <Text fontSize="12px" color="red.500" mb={3}>
                  {pauseError}
                </Text>
              )}
              <Flex gap={2} justifyContent="flex-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPauseModal(false)}
                  disabled={isPausing}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  bg={isAdminOrManager ? '#E07070' : '#E8A838'}
                  color="white"
                  _hover={{ bg: isAdminOrManager ? '#C55' : '#D09730' }}
                  onClick={handlePause}
                  disabled={isPausing}
                >
                  {isPausing
                    ? 'Processing…'
                    : isAdminOrManager
                      ? 'Pause Project'
                      : 'Request Pause'}
                </Button>
              </Flex>
            </Box>
          </Box>
        </Portal>
      )}
    </>
  );
};
