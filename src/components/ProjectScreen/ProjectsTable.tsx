import { Box, Flex, Text } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { Meta4ERPTable, type TableColumn } from '../ui/Meta4ERPTable';
import type { Project } from '../../store/projectStore';
import { useState } from 'react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { useProjectStore } from '../../store';
import { useAuthStore } from '../../store/authStore';

interface ProjectsTableProps {
  data: Project[];
}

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
        onClick={() => {
          console.log(
            '[ProjectsTable] name click item:',
            item,
            'item.id:',
            item.id,
            'type:',
            typeof item.id
          );
          navigate(`/projects/${item.id}`);
        }}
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
    render: (item) => {
      const colors: Record<string, string> = {
        Active: '#1447E6',
        'In Progress': '#F59E0B',
        Completed: '#111723',
        'On Hold': '#EF4444',
      };
      return (
        <Box
          as="span"
          px={2}
          py={1}
          borderRadius="full"
          bg={`${colors[item.status]}20`}
          color={colors[item.status]}
          fontSize="sm"
        >
          {item.status}
        </Box>
      );
    },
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
          alignItems="center"
          justifyContent="space-between"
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
            <Flex gap={3}>
              {selectedIds.length === 1 && selectedProject && (
                <Meta4ERPButton width="auto" py="8px" onClick={openEdit}>
                  Edit project
                </Meta4ERPButton>
              )}
              <Meta4ERPButton
                width="auto"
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

      <Meta4ERPTable
        data={data}
        columns={getColumns(navigate)}
        showCheckboxes
        onSelectionChange={handleSelectionChange}
        onRowClick={(item) => {
          console.log(
            '[ProjectsTable] row click item:',
            item,
            'item.id:',
            item.id,
            'type:',
            typeof item.id
          );
          navigate(`/projects/${item.id}`);
        }}
        pageSize={25}
      />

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
            minW="380px"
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
