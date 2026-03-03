import {
  Box,
  Flex,
  Text,
  useMediaQuery,
  Button,
  Textarea,
  Portal,
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Meta4ERPTable,
  type TableColumn,
  type TableAction,
} from '../ui/Meta4ERPTable';
import type { Project } from '../../store/projectStore';
import { useState, useRef, useEffect, useMemo } from 'react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { Checkbox } from '@chakra-ui/react';
import {
  resumeProject,
  requestPauseProject,
  deliverProject,
  archiveProject,
  addProductionStationsToProject,
} from '../../api/projects';
import { useWorkstationStore } from '../../store/workstationStore';

interface ProjectsTableProps {
  data: Project[];
  /** When true, design projects (only design workstations) show "Ready for production" in the action menu. */
  showReadyForProduction?: boolean;
}

const ThreeDotsIcon = () => (
  <Box
    as="svg"
    width="20px"
    height="20px"
    fill="none"
    cursor="pointer"
    display="flex"
    alignItems="center"
    justifyContent="center"
    _hover={{ opacity: 0.7 }}
  >
    <circle cx="12" cy="5" r="2" fill="#4A5565" />
    <circle cx="12" cy="12" r="2" fill="#4A5565" />
    <circle cx="12" cy="19" r="2" fill="#4A5565" />
  </Box>
);

const STATUS_COLORS: Record<string, string> = {
  Active: '#1447E6',
  'In Progress': '#F59E0B',
  Completed: '#111723',
  'On Hold': '#EF4444',
  Delivered: '#059669',
  Archived: '#6B7280',
};

const getColumns = (
  navigate: (path: string) => void
): TableColumn<Project>[] => [
  {
    key: 'name',
    label: 'Project Name',
    render: (item) => (
      <Text
        cursor="pointer"
        color="#111723"
        _hover={{ textDecoration: 'underline' }}
        onClick={() => navigate(`/projects/${item.id}`)}
      >
        {item.name}
      </Text>
    ),
  },
  { key: 'idTag', label: 'ID' },
  { key: 'quantity', label: 'Quantity' },
  {
    key: 'workstations',
    label: 'Workstations',
    render: (item) => {
      const workstationsWithQuantity = item.workstations.filter(
        (ws) => (ws.quantity ?? 0) > 0
      );
      if (workstationsWithQuantity.length === 0) return null;
      return (
        <Box
          display="grid"
          gridTemplateColumns={
            workstationsWithQuantity.length > 2 ? '1fr 1fr' : '1fr'
          }
          gap={3}
          maxW="fit-content"
        >
          {workstationsWithQuantity.map((ws) => (
            <Box
              key={ws.name}
              as="span"
              px={3}
              py={1.5}
              bg="#E9EEF9"
              color="#101828"
              fontSize="sm"
              fontWeight={500}
              textAlign="center"
              borderRadius="8px"
            >
              {ws.name} ({ws.quantity})
            </Box>
          ))}
        </Box>
      );
    },
  },
  {
    key: 'status',
    label: 'Status',
    render: (item) => (
      <Box
        as="span"
        px={2}
        py={1}
        borderRadius="full"
        bg={`${STATUS_COLORS[item.status]}20`}
        color={STATUS_COLORS[item.status]}
        fontSize="sm"
      >
        {item.status}
      </Box>
    ),
  },
];

// Action menu for project rows – Pause / Resume / Deliver / Archive / Ready for production
const ProjectsActionMenu = ({
  project,
  canPause,
  canResume,
  isDirectPause,
  isDesignProject,
  canDeliverOrArchive,
  onPause,
  onResume,
  onDeliver,
  onArchive,
  onReadyForProduction,
}: {
  project: Project;
  canPause: boolean;
  canResume: boolean;
  isDirectPause: boolean;
  isDesignProject?: boolean;
  canDeliverOrArchive: boolean;
  onPause: (project: Project) => void;
  onResume: (project: Project) => void;
  onDeliver?: (project: Project) => void;
  onArchive?: (project: Project) => void;
  onReadyForProduction?: (project: Project) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, left: rect.left - 80 });
    }
    setOpen((v) => !v);
  };

  const hasStations = (project.workstations?.length ?? 0) > 0;
  const showPause =
    canPause &&
    hasStations &&
    project.status !== 'On Hold' &&
    project.status !== 'Completed' &&
    project.status !== 'Delivered' &&
    project.status !== 'Archived';
  const showResume = canResume && project.status === 'On Hold';
  const showDeliver =
    canDeliverOrArchive &&
    (project.status === 'Active' || project.status === 'In Progress') &&
    onDeliver;
  const showArchive =
    canDeliverOrArchive && project.status === 'Delivered' && onArchive;
  const showReadyForProduction = Boolean(
    isDesignProject && onReadyForProduction
  );
  if (
    !showPause &&
    !showResume &&
    !showDeliver &&
    !showArchive &&
    !showReadyForProduction
  )
    return null;

  return (
    <>
      <Box ref={triggerRef} onClick={toggle}>
        <ThreeDotsIcon />
      </Box>
      {open && pos && (
        <Portal>
          <Box
            ref={menuRef}
            position="fixed"
            top={`${pos.top}px`}
            left={`${pos.left}px`}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="8px"
            boxShadow="0 4px 12px rgba(0,0,0,0.1)"
            zIndex={9999}
            minW="140px"
            py={1}
          >
            {showPause && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: '#FEF3C7' }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onPause(project);
                }}
              >
                <Text fontSize="13px" color="#92400E">
                  {isDirectPause ? 'Pause project' : 'Request pause'}
                </Text>
              </Box>
            )}
            {showResume && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: '#E8F5E9' }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onResume(project);
                }}
              >
                <Text fontSize="13px" color="#2E7D32">
                  Resume project
                </Text>
              </Box>
            )}
            {showReadyForProduction && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: '#E3F2FD' }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onReadyForProduction?.(project);
                }}
              >
                <Text fontSize="13px" color="#1447E6">
                  Ready for production
                </Text>
              </Box>
            )}
            {showDeliver && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: '#D1FAE5' }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onDeliver?.(project);
                }}
              >
                <Text fontSize="13px" color="#059669">
                  Mark as completed
                </Text>
              </Box>
            )}
            {showArchive && (
              <Box
                px={3}
                py={2}
                cursor="pointer"
                _hover={{ bg: '#F3F4F6' }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  setOpen(false);
                  onArchive?.(project);
                }}
              >
                <Text fontSize="13px" color="#6B7280">
                  Archive
                </Text>
              </Box>
            )}
          </Box>
        </Portal>
      )}
    </>
  );
};

// Modal: select production workstations to add to a design project (backend: PATCH add-production-stations)
const ReadyForProductionModal = ({
  project,
  designStationIds,
  onClose,
  onSuccess,
}: {
  project: Project;
  designStationIds: Set<string>;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const token = useAuthStore((s) => s.token);
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { fetchProjects, openSuccessPopup } = useProjectStore();

  const productionWorkstations = useMemo(
    () => workstations.filter((ws) => !designStationIds.has(ws.id)),
    [workstations, designStationIds]
  );

  useEffect(() => {
    if (token && workstations.length === 0) fetchWorkstations(token);
  }, [token, workstations.length, fetchWorkstations]);

  const handleSubmit = async () => {
    const selectedIds = productionWorkstations
      .filter((ws) => selected[ws.id])
      .map((ws) => ws.id);
    if (selectedIds.length === 0) {
      setError('Select at least one production workstation.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await addProductionStationsToProject(
        project.id,
        selectedIds,
        token ?? undefined
      );
      await fetchProjects(token ?? undefined);
      openSuccessPopup('Project is now ready for production.');
      onSuccess();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to add production stations'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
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
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW="440px"
          w="90%"
          maxH="85vh"
          overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            Ready for production
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            Add production workstations to <strong>{project.name}</strong>. The
            project will appear under the Production ready tab.
          </Text>
          <Text fontSize="13px" fontWeight={500} color="#111723" mb={2}>
            Select production workstations
          </Text>
          <Box
            display="grid"
            gridTemplateColumns="repeat(2, 1fr)"
            gap={2}
            mb={4}
          >
            {productionWorkstations.map((ws) => (
              <Checkbox.Root
                key={ws.id}
                checked={selected[ws.id] ?? false}
                onCheckedChange={(e) =>
                  setSelected((prev) => ({
                    ...prev,
                    [ws.id]: e.checked === true,
                  }))
                }
              >
                <Checkbox.HiddenInput />
                <Checkbox.Control borderRadius="4px" />
                <Checkbox.Label fontSize="13px" color="#111723">
                  {ws.name}
                </Checkbox.Label>
              </Checkbox.Root>
            ))}
          </Box>
          {productionWorkstations.length === 0 && (
            <Text fontSize="13px" color="#4A5565" mb={4}>
              No production workstations found. Ensure workstations are loaded.
            </Text>
          )}
          {error && (
            <Text fontSize="12px" color="red.500" mb={3}>
              {error}
            </Text>
          )}
          <Flex gap={2} justifyContent="flex-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Meta4ERPButton
              width="auto"
              py="8px"
              onClick={handleSubmit}
              disabled={loading || productionWorkstations.length === 0}
            >
              {loading ? 'Updating…' : 'Add and mark ready'}
            </Meta4ERPButton>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

// Modal for pause reason (projects page – station picker when multiple, else first station)
const PauseProjectModal = ({
  project,
  onClose,
  onSuccess,
}: {
  project: Project;
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { token } = useAuthStore();
  const stationId = project.workstations?.[0]?.id ?? null;

  const handleSubmit = async () => {
    if (!stationId) {
      setError('Project has no stations assigned.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await requestPauseProject(
        project.id,
        stationId,
        reason || undefined,
        token ?? undefined
      );
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to pause project');
    } finally {
      setLoading(false);
    }
  };

  return (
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
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW="440px"
          w="90%"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            Pause project
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            This will pause <strong>{project.name}</strong>.
          </Text>
          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Reason (optional)
          </Text>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why should this project be paused?"
            fontSize="13px"
            borderColor="#E2E8F0"
            _focus={{ borderColor: '#3182CE' }}
            rows={3}
            mb={3}
          />
          {error && (
            <Text fontSize="12px" color="red.500" mb={3}>
              {error}
            </Text>
          )}
          <Flex gap={2} justifyContent="flex-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              bg="#E8A838"
              color="white"
              _hover={{ bg: '#D09730' }}
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Processing…' : 'Pause project'}
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

export const ProjectsTable = ({
  data,
  showReadyForProduction = false,
}: ProjectsTableProps) => {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const currentUser = useAuthStore((s) => s.currentUserProfile);
  const queryClient = useQueryClient();
  const isAdmin = currentUser?.role === 'ADMIN';
  const isAdminOrManager =
    currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER';
  const isTeamLead =
    currentUser?.role === 'STAFF' &&
    (currentUser?.leadingStations?.length ?? 0) > 0;
  const canPause = isAdminOrManager || isTeamLead;
  const { updateProject, deleteProjects, fetchProjects, openSuccessPopup } =
    useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [isResuming, setIsResuming] = useState(false);
  const [pauseTarget, setPauseTarget] = useState<Project | null>(null);
  const [readyForProductionTarget, setReadyForProductionTarget] =
    useState<Project | null>(null);
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);

  const designStationIds = useMemo(() => {
    if (!showReadyForProduction) return new Set<string>();
    return new Set(
      workstations
        .filter((ws) => ws.category?.toLowerCase().includes('design'))
        .map((ws) => ws.id)
    );
  }, [showReadyForProduction, workstations]);

  useEffect(() => {
    if (showReadyForProduction && token && workstations.length === 0) {
      fetchWorkstations(token);
    }
  }, [showReadyForProduction, token, workstations.length, fetchWorkstations]);

  const selectedProject =
    selectedIds.length === 1
      ? data.find((p) => p.id === selectedIds[0])
      : undefined;
  const selectedProjectOnHold =
    selectedIds.length === 1 && selectedProject?.status === 'On Hold';

  const handleResume = async () => {
    if (!selectedProject || selectedProject.status !== 'On Hold' || !token)
      return;
    await handleResumeProject(selectedProject);
  };

  const handleResumeProject = async (p: Project) => {
    if (p.status !== 'On Hold' || !token) return;
    setIsResuming(true);
    try {
      await resumeProject(p.id, token);
      openSuccessPopup('Project resumed successfully.');
      queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
      queryClient.invalidateQueries({ queryKey: ['projects-all'] });
      fetchProjects(token);
      setSelectedIds([]);
    } catch (err) {
      openSuccessPopup(
        'Error',
        err instanceof Error ? err.message : 'Failed to resume project'
      );
    } finally {
      setIsResuming(false);
    }
  };

  const handleDeliverProject = async (p: Project) => {
    if ((p.status !== 'Active' && p.status !== 'In Progress') || !token) return;
    try {
      await deliverProject(p.id, token);
      openSuccessPopup('Project marked as delivered.');
      queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
      queryClient.invalidateQueries({ queryKey: ['projects-all'] });
      await fetchProjects(token);
      setSelectedIds([]);
    } catch (err) {
      openSuccessPopup(
        'Error',
        err instanceof Error ? err.message : 'Failed to mark as delivered'
      );
    }
  };

  const handleArchiveProject = async (p: Project) => {
    if (p.status !== 'Delivered' || !token) return;
    try {
      await archiveProject(p.id, token);
      openSuccessPopup('Project archived.');
      queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
      queryClient.invalidateQueries({ queryKey: ['projects-all'] });
      await fetchProjects(token);
      setSelectedIds([]);
    } catch (err) {
      openSuccessPopup(
        'Error',
        err instanceof Error ? err.message : 'Failed to archive project'
      );
    }
  };

  const handleSelectionChange = (selectedIds: string[]) => {
    setSelectedIds(selectedIds);
  };

  const tableActions: TableAction<Project>[] =
    canPause || isAdminOrManager || showReadyForProduction
      ? [
          {
            tooltip: 'Actions',
            render: (item) => {
              const isDesignProject =
                showReadyForProduction &&
                item.workstations.length > 0 &&
                item.workstations.every((ws) => designStationIds.has(ws.id));
              return (
                <ProjectsActionMenu
                  project={item}
                  canPause={canPause}
                  canResume={isAdminOrManager}
                  isDirectPause={isAdminOrManager}
                  isDesignProject={isDesignProject}
                  canDeliverOrArchive={isAdminOrManager}
                  onPause={(p) => setPauseTarget(p)}
                  onResume={handleResumeProject}
                  onDeliver={handleDeliverProject}
                  onArchive={handleArchiveProject}
                  onReadyForProduction={setReadyForProductionTarget}
                />
              );
            },
          },
        ]
      : [];

  const openEdit = () => {
    if (!selectedProject) return;
    setEditName(selectedProject.name);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!selectedProject || !editName.trim()) {
      setIsEditing(false);
      return;
    }
    await updateProject(
      selectedProject.id,
      {
        projectName: editName.trim(),
      },
      token || undefined
    );
    setIsEditing(false);
  };

  return (
    <Box>
      {selectedIds.length > 0 && (
        <Flex
          mb={4}
          flexDirection={isMobile ? 'column' : 'row'}
          alignItems={isMobile ? 'stretch' : 'center'}
          justifyContent="space-between"
          gap={3}
          border="1px solid #D1D5DC"
          borderRadius="8px"
          p={3}
          bg="#F8FAFF"
        >
          <Text fontSize="14px" color="#4A5565">
            {selectedIds.length === 1 && selectedProject
              ? `1 project selected: ${selectedProject.name}`
              : `${selectedIds.length} projects selected`}
          </Text>
          {(isAdmin || selectedProjectOnHold) && (
            <Flex gap={3} flexWrap="wrap">
              {selectedProjectOnHold && isAdminOrManager && (
                <Meta4ERPButton
                  width={isMobile ? '100%' : 'auto'}
                  py="8px"
                  bg="#5CB882"
                  _hover={{ bg: '#4AA872' }}
                  onClick={handleResume}
                  loading={isResuming}
                >
                  Resume project
                </Meta4ERPButton>
              )}
              {selectedIds.length === 1 && selectedProject && isAdmin && (
                <Meta4ERPButton
                  width={isMobile ? '100%' : 'auto'}
                  py="8px"
                  onClick={openEdit}
                >
                  Edit project
                </Meta4ERPButton>
              )}
              {isAdmin && (
                <Meta4ERPButton
                  width={isMobile ? '100%' : 'auto'}
                  py="8px"
                  bg="#EF4444"
                  _hover={{ bg: '#DC2626' }}
                  onClick={async () => {
                    await deleteProjects(selectedIds, token || undefined);
                    setSelectedIds([]);
                  }}
                >
                  Delete {selectedIds.length > 1 ? 'all' : 'project'}
                </Meta4ERPButton>
              )}
            </Flex>
          )}
        </Flex>
      )}

      {isMobile ? (
        <Box display="flex" flexDirection="column" gap={3}>
          {data.map((item) => (
            <Box
              key={item.id}
              border="1px solid #E4E7EC"
              borderRadius="xl"
              p={4}
              bg="white"
              cursor="pointer"
              onClick={() => navigate(`/projects/${item.id}`)}
              _hover={{ borderColor: '#1447E6', boxShadow: 'sm' }}
              transition="all 0.2s"
            >
              <Flex alignItems="flex-start" gap={3}>
                <Box mt={1} onClick={(e) => e.stopPropagation()}>
                  <Checkbox.Root
                    checked={selectedIds.includes(item.id)}
                    onCheckedChange={(e) => {
                      const checked = e.checked === true;
                      setSelectedIds((prev) =>
                        checked
                          ? prev.includes(item.id)
                            ? prev
                            : [...prev, item.id]
                          : prev.filter((s) => s !== item.id)
                      );
                    }}
                  >
                    <Checkbox.HiddenInput />
                    <Checkbox.Control borderRadius="4px" />
                  </Checkbox.Root>
                </Box>
                <Box flex={1} minW={0}>
                  <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
                    {item.name}
                  </Text>
                  <Text fontSize="13px" color="#4A5565" mb={2}>
                    {item.idTag} · Qty {item.quantity}
                  </Text>
                  <Flex flexWrap="wrap" gap={2} mb={2}>
                    {item.workstations.map((ws) => (
                      <Box
                        key={ws.name}
                        as="span"
                        px={2}
                        py={1}
                        bg="#E9EEF9"
                        color="#101828"
                        fontSize="xs"
                        fontWeight={500}
                        borderRadius="6px"
                      >
                        {ws.name} ({ws.quantity})
                      </Box>
                    ))}
                  </Flex>
                  <Box
                    as="span"
                    px={2}
                    py={0.5}
                    borderRadius="full"
                    bg={`${STATUS_COLORS[item.status]}20`}
                    color={STATUS_COLORS[item.status]}
                    fontSize="xs"
                  >
                    {item.status}
                  </Box>
                </Box>
              </Flex>
            </Box>
          ))}
        </Box>
      ) : (
        <Meta4ERPTable
          data={data}
          columns={getColumns(navigate)}
          actions={tableActions}
          showCheckboxes
          onSelectionChange={handleSelectionChange}
          onRowClick={(item) => navigate(`/projects/${item.id}`)}
          pageSize={10}
        />
      )}

      {isEditing && selectedProject && (
        <Box
          position="fixed"
          top={0}
          left={0}
          right={0}
          bottom={0}
          bg="rgba(0,0,0,0.4)"
          zIndex={1500}
          display="flex"
          alignItems="center"
          justifyContent="center"
          onClick={() => setIsEditing(false)}
        >
          <Box
            bg="white"
            p={5}
            borderRadius="12px"
            border="1px solid #D1D5DC"
            minW={{ base: '280px', md: '380px' }}
            maxW={{ base: 'calc(100vw - 32px)', md: 'none' }}
            mx={4}
            onClick={(e) => e.stopPropagation()}
          >
            <Text fontSize="18px" fontWeight={500} mb={3} color="#111723">
              Edit project
            </Text>
            <Meta4ERPInputField
              label="Project Name"
              type="text"
              placeholder="Project name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
            <Text mt={3} fontSize="12px" color="#718096">
              Editing quantity and workstations will be available soon. For now,
              you can only change the project name.
            </Text>
            <Flex mt={5} justifyContent="flex-end" gap={3}>
              <Meta4ERPButton
                width="auto"
                py="8px"
                bg="white"
                color="#111723"
                _hover={{ bg: '#F5F5F5' }}
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </Meta4ERPButton>
              <Meta4ERPButton width="auto" py="8px" onClick={handleSave}>
                Save
              </Meta4ERPButton>
            </Flex>
          </Box>
        </Box>
      )}

      {pauseTarget && (
        <PauseProjectModal
          project={pauseTarget}
          onClose={() => setPauseTarget(null)}
          onSuccess={() => {
            openSuccessPopup(
              isAdminOrManager
                ? 'Project paused successfully.'
                : 'Request sent successfully.'
            );
            queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
            queryClient.invalidateQueries({ queryKey: ['projects-all'] });
            fetchProjects(token ?? undefined);
            setPauseTarget(null);
          }}
        />
      )}

      {readyForProductionTarget && (
        <ReadyForProductionModal
          project={readyForProductionTarget}
          designStationIds={designStationIds}
          onClose={() => setReadyForProductionTarget(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['projectsByStation'] });
            queryClient.invalidateQueries({ queryKey: ['projects-all'] });
            fetchProjects(token ?? undefined);
            setReadyForProductionTarget(null);
          }}
        />
      )}
    </Box>
  );
};
