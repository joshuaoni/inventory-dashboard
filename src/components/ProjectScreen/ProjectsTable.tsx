import { Box, Flex, Text, useMediaQuery } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { Meta4ERPTable, type TableColumn } from '../ui/Meta4ERPTable';
import type { Project } from '../../store/projectStore';
import { useState } from 'react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';
import { Checkbox } from '@chakra-ui/react';

interface ProjectsTableProps {
  data: Project[];
}

const STATUS_COLORS: Record<string, string> = {
  Active: '#1447E6',
  'In Progress': '#F59E0B',
  Completed: '#111723',
  'On Hold': '#EF4444',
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
    render: (item) => (
      <Box
        display="grid"
        gridTemplateColumns={item.workstations.length > 2 ? '1fr 1fr' : '1fr'}
        gap={3}
        maxW="fit-content"
      >
        {item.workstations.map((ws) => (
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
    ),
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

export const ProjectsTable = ({ data }: ProjectsTableProps) => {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const currentUser = useAuthStore((s) => s.currentUserProfile);
  const isAdmin = currentUser?.role === 'ADMIN';
  const { updateProject, deleteProjects } = useProjectStore();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [isMobile] = useMediaQuery(['(max-width: 768px)']);

  const handleSelectionChange = (selectedIds: string[]) => {
    setSelectedIds(selectedIds);
  };

  const selectedProject =
    selectedIds.length === 1 ? data.find((p) => p.id === selectedIds[0]) : undefined;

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
          {isAdmin && (
            <Flex gap={3} flexWrap="wrap">
              {selectedIds.length === 1 && selectedProject && (
                <Meta4ERPButton width={isMobile ? '100%' : 'auto'} py="8px" onClick={openEdit}>
                  Edit project
                </Meta4ERPButton>
              )}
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
              Editing quantity and workstations will be available soon. For now, you can
              only change the project name.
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
    </Box>
  );
};
