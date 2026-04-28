import { useEffect, useMemo, useState } from 'react';
import { Box, Flex, Text, Textarea, Input } from '@chakra-ui/react';
import type { Project } from '../../store/projectStore';
import { useWorkstationStore } from '../../store/workstationStore';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import {
  COMPONENT_OPTIONS,
  PROJECT_TAG_OPTIONS,
} from '../NewProjectPopup/ProjectDetailsForm';
import type {
  ProjectComponentOption,
  UpdateProjectRequest,
} from '../../api/projects';
import { updateProject } from '../../api/projects';

type DesignWorkflowMode = 'TRANSFER_REQUIRED' | 'INDEPENDENT';

function sameComponentSelection(
  a: ProjectComponentOption[],
  b: readonly string[] | undefined
): boolean {
  const left = new Set(a);
  const right = new Set(b ?? []);
  if (left.size !== right.size) return false;
  for (const x of left) {
    if (!right.has(x)) return false;
  }
  return true;
}

const DESIGN_WORKFLOW_OPTIONS: {
  value: DesignWorkflowMode;
  label: string;
}[] = [
  { value: 'TRANSFER_REQUIRED', label: 'Sequential (transfers)' },
  { value: 'INDEPENDENT', label: 'Parallel (independent)' },
];


export interface EditProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project | null;
  token: string | undefined;
  /** Called after a successful API update (invalidate queries, refetch, toast, etc.). */
  onAfterSave: () => void | Promise<void>;
}

export function EditProjectModal({
  isOpen,
  onClose,
  project,
  token,
  onAfterSave,
}: EditProjectModalProps) {
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editProjectType, setEditProjectType] = useState<'INTERNAL' | 'CLIENT'>(
    'INTERNAL'
  );
  const [editDeadline, setEditDeadline] = useState('');
  const [editProjectTag, setEditProjectTag] = useState('');
  const [editComponents, setEditComponents] = useState<ProjectComponentOption[]>([]);
  const [editDesignWorkflowMode, setEditDesignWorkflowMode] =
    useState<DesignWorkflowMode>('TRANSFER_REQUIRED');
  const [editWorkstationIds, setEditWorkstationIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const { workstations: workstationsFromStore, fetchWorkstations } = useWorkstationStore();

  // Design workstations already on the project (locked — cannot be removed)
  const existingDesignWorkstations = useMemo(
    () =>
      (project?.workstations ?? []).filter((ws) =>
        workstationsFromStore.some(
          (w) => w.id === ws.id && w.category?.toLowerCase().includes('design')
        )
      ),
    [project, workstationsFromStore]
  );

  const existingDesignWsIds = useMemo(
    () => new Set(existingDesignWorkstations.map((ws) => ws.id)),
    [existingDesignWorkstations]
  );

  // Only design workstations NOT already on the project are selectable
  const workstationOptions = useMemo(
    () =>
      workstationsFromStore
        .filter(
          (ws) =>
            ws.category?.toLowerCase().includes('design') &&
            !existingDesignWsIds.has(ws.id)
        )
        .map((ws) => ({ value: ws.id, label: ws.name })),
    [workstationsFromStore, existingDesignWsIds]
  );

  const projectDesignStationCount = useMemo(() => {
    return existingDesignWorkstations.length + editWorkstationIds.length;
  }, [existingDesignWorkstations, editWorkstationIds]);

  const showDesignWorkflowField = projectDesignStationCount >= 2;

  // Hide workstation selector for production projects (any non-design, non-fulfillment workstation present)
  const isDesignOnlyProject = useMemo(() => {
    if (!project?.workstations?.length) return true;
    return project.workstations.every((ws) =>
      workstationsFromStore.some(
        (w) => w.id === ws.id && (
          w.category?.toLowerCase().includes('design') ||
          w.name?.trim().toLowerCase() === 'fulfillment'
        )
      ) || ws.name?.trim().toLowerCase() === 'fulfillment'
    );
  }, [project, workstationsFromStore]);

  useEffect(() => {
    if (!isOpen || !project) return;
    setEditName(project.name);
    setEditDescription(project.description ?? '');
    setEditProjectType(
      (project.projectType as 'INTERNAL' | 'CLIENT') ?? 'INTERNAL'
    );
    setEditDeadline(project.rawDeadline?.slice(0, 10) ?? '');
    setEditProjectTag(project.projectTag ?? '');
    setEditComponents((project.components ?? []) as ProjectComponentOption[]);
    setEditDesignWorkflowMode(
      project.designWorkflowMode === 'INDEPENDENT' ? 'INDEPENDENT' : 'TRANSFER_REQUIRED'
    );
    // Start empty — user can only add new workstations, not remove existing ones
    setEditWorkstationIds([]);
    // Ensure workstations are loaded for the dropdown
    if (token && workstationsFromStore.length === 0) {
      void fetchWorkstations(token);
    }
  }, [isOpen, project]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async () => {
    if (!project?.id || !editName.trim() || !token) return;
    setIsSaving(true);
    try {
      const patch: UpdateProjectRequest = {};
      const nameTrimmed = editName.trim();
      if (nameTrimmed !== project.name) {
        patch.projectName = nameTrimmed;
      }
      const descTrimmed = editDescription.trim();
      const origDesc = (project.description ?? '').trim();
      if (descTrimmed !== origDesc) {
        patch.description = descTrimmed || undefined;
      }
      const origType =
        (project.projectType as 'INTERNAL' | 'CLIENT') ?? 'INTERNAL';
      if (editProjectType !== origType) {
        patch.projectType = editProjectType;
      }
      const origDeadline = project.rawDeadline?.slice(0, 10) ?? '';
      const newDeadline = editDeadline || '';
      if (newDeadline !== origDeadline) {
        patch.deadline = newDeadline || undefined;
      }
      const origTag =
        project.projectTag === 'PROTOTYPE' || project.projectTag === 'MASS_PRODUCTION'
          ? project.projectTag
          : '';
      const newTag =
        editProjectTag === 'PROTOTYPE' || editProjectTag === 'MASS_PRODUCTION'
          ? editProjectTag
          : '';
      if (newTag !== origTag && newTag) {
        patch.projectTag = newTag;
      }
      if (!sameComponentSelection(editComponents, project.components)) {
        patch.components = editComponents;
      }
      const origWorkflow: DesignWorkflowMode =
        project.designWorkflowMode === 'INDEPENDENT'
          ? 'INDEPENDENT'
          : 'TRANSFER_REQUIRED';
      if (
        showDesignWorkflowField &&
        editDesignWorkflowMode !== origWorkflow
      ) {
        patch.designWorkflowMode = editDesignWorkflowMode;
      }
      if (editWorkstationIds.length > 0) {
        patch.stations = [
          ...existingDesignWorkstations.map((ws, i) => ({
            station: ws.id,
            index: i,
            ...(ws.assignedToIds?.length ? { assignedTo: ws.assignedToIds } : {}),
          })),
          ...editWorkstationIds.map((id, i) => ({
            station: id,
            index: existingDesignWorkstations.length + i,
          })),
        ];
      }
      if (Object.keys(patch).length === 0) {
        onClose();
        return;
      }
      await updateProject(project.id, patch, token);
      await onAfterSave();
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen || !project) return null;

  return (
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
      p={4}
      overflowY="auto"
      onClick={onClose}
    >
      <Box
        bg="white"
        p={5}
        borderRadius="12px"
        border="1px solid #D1D5DC"
        minW={{ base: '280px', sm: '420px' }}
        maxW={{ base: 'calc(100vw - 32px)', sm: '520px' }}
        w="100%"
        maxH="90vh"
        overflowY="auto"
        my="auto"
        onClick={(e) => e.stopPropagation()}
      >
        <Text fontSize="18px" fontWeight={500} mb={4} color="#111723">
          Edit project
        </Text>
        <Flex flexDirection="column" gap={3}>
          <Meta4ERPInputField
            label="Project name"
            type="text"
            placeholder="Project name"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <Box>
            <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
              Description
            </Text>
            <Textarea
              placeholder="Description"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              size="sm"
              borderColor="#E2E8F0"
              borderRadius="6px"
              minH="60px"
              color="#111723"
            />
          </Box>
          <Box>
            <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
              Project type
            </Text>
            <select
              value={editProjectType}
              onChange={(e) =>
                setEditProjectType(e.target.value as 'INTERNAL' | 'CLIENT')
              }
              style={{
                width: '100%',
                height: '36px',
                padding: '0 10px',
                fontSize: '14px',
                border: '1px solid #E2E8F0',
                borderRadius: '6px',
                backgroundColor: 'white',
                color: '#111723',
              }}
            >
              <option value="INTERNAL">Internal</option>
              <option value="CLIENT">Client</option>
            </select>
          </Box>
          <Box>
            <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
              Due Date
            </Text>
            <Input
              type="date"
              size="sm"
              value={editDeadline}
              onChange={(e) => setEditDeadline(e.target.value)}
              borderColor="#E2E8F0"
              borderRadius="6px"
              color="#111723"
            />
          </Box>
          <Box>
            <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
              Project tag
            </Text>
            <Meta4ERPSelect
              placeholder="Select project tag"
              options={PROJECT_TAG_OPTIONS}
              value={editProjectTag}
              zIndex={1600}
              onChange={(v) =>
                setEditProjectTag(typeof v === 'string' ? v : (v?.[0] ?? ''))
              }
            />
          </Box>
          <Box>
            <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
              Components
            </Text>
            <Meta4ERPSelect
              placeholder="Select components"
              options={COMPONENT_OPTIONS}
              value={editComponents}
              zIndex={1600}
              onChange={(v) =>
                setEditComponents(
                  (Array.isArray(v) ? v : v ? [v] : []) as ProjectComponentOption[]
                )
              }
              multiple
            />
          </Box>
          {isDesignOnlyProject && (
            <Box>
              <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                Workstations
              </Text>
              {existingDesignWorkstations.length > 0 && (
                <Flex flexWrap="wrap" gap={1} mb={2}>
                  {existingDesignWorkstations.map((ws) => (
                    <Box
                      key={ws.id}
                      px={2}
                      py={0.5}
                      bg="#EEF2FF"
                      borderRadius="4px"
                      fontSize="12px"
                      color="#4B5563"
                    >
                      {ws.name}
                    </Box>
                  ))}
                </Flex>
              )}
              {workstationOptions.length > 0 && (
                <Meta4ERPSelect
                  placeholder="Add workstations"
                  options={workstationOptions}
                  value={editWorkstationIds}
                  zIndex={1600}
                  onChange={(v) =>
                    setEditWorkstationIds(Array.isArray(v) ? v : v ? [v] : [])
                  }
                  multiple
                />
              )}
              {workstationOptions.length === 0 && existingDesignWorkstations.length > 0 && (
                <Text fontSize="12px" color="#9CA3AF">All design workstations already added.</Text>
              )}
            </Box>
          )}
          {showDesignWorkflowField && (
            <Box>
              <Text fontSize="12px" fontWeight={500} color="#4A5565" mb={1}>
                Design workflow
              </Text>
              <Meta4ERPSelect
                placeholder="Design workflow"
                options={DESIGN_WORKFLOW_OPTIONS}
                value={editDesignWorkflowMode}
                zIndex={1600}
                onChange={(v) => {
                  const raw = typeof v === 'string' ? v : (v?.[0] ?? '');
                  if (raw === 'INDEPENDENT' || raw === 'TRANSFER_REQUIRED') {
                    setEditDesignWorkflowMode(raw);
                  }
                }}
              />
              <Text fontSize="11px" color="#4A5565" mt={1}>
                Applies when the project has multiple design workstations.
              </Text>
            </Box>
          )}
        </Flex>
        <Flex mt={5} justifyContent="flex-end" gap={3}>
          <Meta4ERPButton
            width="auto"
            py="8px"
            bg="white"
            color="#111723"
            _hover={{ bg: '#F5F5F5' }}
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </Meta4ERPButton>
          <Meta4ERPButton
            width="auto"
            py="8px"
            onClick={handleSave}
            loading={isSaving}
          >
            Save
          </Meta4ERPButton>
        </Flex>
      </Box>
    </Box>
  );
}
