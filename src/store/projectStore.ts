import { create } from 'zustand';
import {
  createProject,
  updateProject,
  deleteProject,
  type ProjectApiResponse,
  type CreateProjectRequest,
  type UpdateProjectRequest,
  type ProjectComponentOption,
  type DesignWorkflowMode,
} from '../api/projects';
import { formatDateOnly, formatDateTimeShort } from '../utils/dateFormat';
import { queryClient } from '../lib/queryClient';
import {
  projectKeys,
  projectsListQueryOptions,
  sortProjectsNewestFirst,
} from '../queries/projects';

export interface Workstation {
  id: string;
  name: string;
  stationType?: string;
  quantity: number;
  /** Quantity in progress at this station (when backend provides it). */
  inProgressQuantity?: number;
  /** Quantity incoming to this station (when backend provides it). */
  incomingQuantity?: number;
  /** Team lead display name for this station (when backend provides it). */
  teamLeadName?: string;
  /** Assigned staff (e.g. for design projects). Display names. */
  assignedTo?: string[];
  /** Workstation end/due date (display). */
  dueDate?: string;
  startDate?: string;
  estimatedDays?: number;
}

export interface Project {
  id: string;
  name: string;
  idTag: string;
  quantity: number;
  quantityOrdered?: number;
  quantityProduced?: number;
  quantityDelivered?: number;
  /** Tag: PROTOTYPE or MASS_PRODUCTION */
  projectTag?: 'PROTOTYPE' | 'MASS_PRODUCTION';
  /** Components tag: UV Print/Sticker, Nameplate, Box, Carton, Acrylic */
  components?: string[];
  dateStarted: string;
  workstations: Workstation[];
  status:
    | 'Active'
    | 'In Progress'
    | 'Production Done'
    | 'Completed'
    | 'On Hold'
    | 'Delivered'
    | 'Archived';
  /** Project deadline / end date (display). */
  deadline?: string;
  /** ISO deadline for comparison (e.g. past-due styling). */
  rawDeadline?: string;
  /** Project start date (ISO for form inputs). */
  rawStartDate?: string;
  // Additional fields for project overview / edit
  description?: string;
  projectType?: 'INTERNAL' | 'CLIENT';
  clientName?: string;
  clientDetails?: string;
  lineOperator?: string;
  createdDate?: string;
  confirmationDate?: string;
  currentStage?: string;
  createdBy?: string; // Display name of user who created the project
  rawCreatedAt?: string; // ISO timestamp of actual creation for correct timeline ordering
  designStarted?: boolean;
  /** True when design-only project has been marked production ready (staging endpoint); show in Production ready tab. */
  productionRequired?: boolean;
  /** Design phase: sequential transfers vs parallel independent design stations. */
  designWorkflowMode?: DesignWorkflowMode;
}

export type StartJobActionMode = 'station' | 'design-project';

/** Pass `{ force: true }` after mutations so the list refetches from the server instead of reusing cached React Query data. */
export type FetchProjectsOptions = { force?: boolean };

// Map API response to Project format
export const mapApiProjectToProject = (apiProject: ProjectApiResponse): Project => {
  // Extract workstations from API response (backend returns them in global display order)
  const workstations: Workstation[] = apiProject.stations
    ? apiProject.stations
        .map((station) => {
          const stationId =
            typeof station.station === 'string'
              ? station.station
              : String(station.station?._id ?? '');
          const stationName =
            typeof station.station === 'object' && station.station !== null && 'name' in station.station
              ? String((station.station as { name?: string }).name ?? '')
              : '';
          const quantity =
            (station as any).quantity !== undefined
              ? (station as any).quantity
              : 0;
          const assignedToRaw = (station as any).assignedTo;
          const assignedTo: string[] = Array.isArray(assignedToRaw)
            ? assignedToRaw.map((u: any) => {
                if (typeof u === 'string') return u;
                const first = u?.firstName ?? '';
                const last = u?.lastName ?? '';
                const name = `${first} ${last}`.trim();
                return name || (u?.email ?? '');
              }).filter(Boolean)
            : [];
          const dueDate = (station as any).dueDate != null
            ? (typeof (station as any).dueDate === 'string'
                ? (station as any).dueDate
                : (station as any).dueDate?.toISOString?.() ?? '')
            : undefined;
          const startDate = (station as any).startDate != null
            ? (typeof (station as any).startDate === 'string'
                ? (station as any).startDate
                : (station as any).startDate?.toISOString?.() ?? '')
            : undefined;
          const st = station as any;
          const stationObj = typeof st.station === 'object' && st.station != null ? st.station : null;
          const teamLead = stationObj?.teamLead;
          const teamLeadName =
            teamLead != null
              ? typeof teamLead === 'object' && 'firstName' in teamLead
                ? `${(teamLead as any).firstName ?? ''} ${(teamLead as any).lastName ?? ''}`.trim() || undefined
                : undefined
              : undefined;
          return {
            id: stationId,
            name: stationName || 'Unknown Station',
            ...(stationObj?.stationType && { stationType: stationObj.stationType }),
            quantity,
            ...(st.inProgressQuantity != null && { inProgressQuantity: st.inProgressQuantity }),
            ...(st.incomingQuantity != null && { incomingQuantity: st.incomingQuantity }),
            ...(teamLeadName && { teamLeadName }),
            ...(assignedTo.length > 0 && { assignedTo }),
            ...(dueDate && { dueDate }),
            ...(startDate && { startDate }),
            ...(st.estimatedDays != null && { estimatedDays: st.estimatedDays }),
          };
        })
        .filter((ws) => ws.id)
    : [];

  // Prefer backend-provided project code when available; otherwise fall back
  // to a generated, human-readable ID based on name and _id.
  const generateIdTag = (name: string, id: string): string => {
    if (!name) {
      return `PRJ-${id.slice(-6).toUpperCase()}`;
    }
    const words = name.split(' ').filter((w) => w.length > 0);
    const initials = words
      .map((word) => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 3);
    const num = id.slice(-3).toUpperCase();
    return `PRJ-${initials || 'PRO'}${num}`;
  };

  // Map backend status (ACTIVE, PENDING, PAUSED, PRODUCTION_DONE, COMPLETED, DELIVERED, ARCHIVED) to display status
  const determineStatus = ():
    | 'Active'
    | 'In Progress'
    | 'Production Done'
    | 'Completed'
    | 'On Hold'
    | 'Delivered'
    | 'Archived' => {
    const raw = (apiProject.status ?? '').toUpperCase();
    if (raw === 'ACTIVE') return 'Active';
    if (raw === 'PRODUCTION_DONE') return 'Production Done';
    if (raw === 'COMPLETED') return 'Completed';
    if (raw === 'PAUSED') return 'On Hold';
    if (raw === 'PENDING') return 'In Progress';
    if (raw === 'DELIVERED') return 'Delivered';
    if (raw === 'ARCHIVED') return 'Archived';
    return 'Active';
  };

  const dateStarted = apiProject.startDate ?? apiProject.createdAt ?? '';
  const createdByName =
    apiProject.createdBy && typeof apiProject.createdBy === 'object'
      ? `${apiProject.createdBy.firstName ?? ''} ${apiProject.createdBy.lastName ?? ''}`.trim()
      : undefined;

  // Prefer explicit project.quantity from API; if missing or zero, fall back to sum of station quantities
  const totalQuantityFromApi =
    typeof apiProject.quantity === 'number' ? apiProject.quantity : 0;
  const totalQuantityFromStations =
    workstations.length > 0
      ? workstations.reduce((sum, ws) => sum + (ws.quantity || 0), 0)
      : 0;

  const mappedQuantity =
    totalQuantityFromApi > 0 ? totalQuantityFromApi : totalQuantityFromStations;

  return {
    id: apiProject._id,
    name: apiProject.projectName || apiProject._id,
    idTag: apiProject.projectCode || generateIdTag(apiProject.projectName || '', apiProject._id),
    quantity: mappedQuantity,
    quantityOrdered: apiProject.quantityOrdered ?? mappedQuantity,
    quantityProduced: apiProject.quantityProduced ?? 0,
    quantityDelivered: apiProject.quantityDelivered ?? 0,
    projectTag:
      apiProject.projectTag === 'PROTOTYPE' || apiProject.projectTag === 'MASS_PRODUCTION'
        ? apiProject.projectTag
        : (apiProject.tags?.projectTag === 'PROTOTYPE' || apiProject.tags?.projectTag === 'MASS_PRODUCTION'
            ? apiProject.tags.projectTag
            : undefined),
    components: Array.isArray(apiProject.components)
      ? apiProject.components
      : Array.isArray(apiProject.tags?.components)
        ? apiProject.tags.components
        : undefined,
    dateStarted,
    workstations,
    status: determineStatus(),
    deadline: apiProject.deadline
      ? formatDateOnly(apiProject.deadline)
      : undefined,
    rawDeadline:
      typeof apiProject.deadline === 'string' ? apiProject.deadline : undefined,
    rawStartDate:
      typeof apiProject.startDate === 'string' ? apiProject.startDate : undefined,
    description: apiProject.description,
    projectType:
      apiProject.projectType === 'CLIENT' || apiProject.projectType === 'INTERNAL'
        ? apiProject.projectType
        : undefined,
    clientName: apiProject.clientName,
    clientDetails: apiProject.clientDetails,
    lineOperator: undefined, // Can be fetched separately if available
    createdBy: createdByName || undefined,
    createdDate: apiProject.createdAt
      ? formatDateTimeShort(apiProject.createdAt)
      : undefined,
    confirmationDate: apiProject.createdAt
      ? formatDateTimeShort(apiProject.createdAt)
      : undefined,
    currentStage: '1st stage of production', // Default, can be calculated based on stations
    rawCreatedAt: apiProject.createdAt,
    designStarted: apiProject.designStarted === true,
    productionRequired: (apiProject as { productionRequired?: boolean }).productionRequired === true,
    designWorkflowMode:
      apiProject.designWorkflowMode === 'INDEPENDENT'
        ? 'INDEPENDENT'
        : apiProject.designWorkflowMode === 'TRANSFER_REQUIRED'
          ? 'TRANSFER_REQUIRED'
          : undefined,
  };
};

/** Draft state for Create Project popup; persisted when user closes popup so it restores on reopen. */
export interface CreateProjectDraft {
  currentStep: number;
  projectType: string;
  startPoint: string;
  projectName: string;
  description: string;
  quantity: string;
  startDate: string;
  endDate: string;
  selectedDesign: Record<string, boolean>;
  selectedProduction: Record<string, boolean>;
  assignedStaff: Record<string, string>;
  workstationDates: Record<string, { startDate: string; endDate: string }>;
  projectTag: string;
  selectedComponents: ProjectComponentOption[];
  attemptedStep: number | null;
  /** When creating a design project with multiple design stations. */
  designWorkflowMode?: DesignWorkflowMode;
}

interface ProjectStore {
  // State
  isNewProjectOpen: boolean;
  createProjectDraft: CreateProjectDraft | null;
  isTransferOrderOpen: boolean;
  isStartJobPopupOpen: boolean;
  selectedProjectForStartJob: Project | null;
  startJobPopupPosition: { top: number; right: number } | null;
  startJobActiveTab: string;
  startJobIncomingTransfers: any[];
  startJobWorkstationId: string | undefined;
  startJobActionMode: StartJobActionMode;
  projects: Project[];
  isLoadingProjects: boolean;
  projectsError: string | null;
  isCreatingProject: boolean;
  createProjectError: string | null;
  isSuccessPopupOpen: boolean;
  successPopupTitle: string;
  successPopupDescription: string | null;

  // Actions
  openNewProject: () => void;
  closeNewProject: () => void;
  saveCreateProjectDraft: (draft: CreateProjectDraft) => void;
  clearCreateProjectDraft: () => void;
  openTransferOrder: () => void;
  closeTransferOrder: () => void;
  openStartJobPopup: (
    project: Project,
    event: React.MouseEvent,
    activeTab?: string,
    incomingTransfers?: any[],
    workstationId?: string,
    actionMode?: StartJobActionMode
  ) => void;
  closeStartJobPopup: (preserveProjectForTransfer?: boolean) => void;
  setProjectForTransfer: (project: Project) => void;
  getProjectById: (id: string) => Project | undefined;
  fetchProjects: (token?: string, options?: FetchProjectsOptions) => Promise<void>;
  createNewProject: (
    data: CreateProjectRequest,
    token?: string
  ) => Promise<void>;
  deleteProjects: (ids: string[], token?: string) => Promise<void>;
  updateProject: (
    id: string,
    data: UpdateProjectRequest,
    token?: string
  ) => Promise<void>;
  openSuccessPopup: (title: string, description?: string) => void;
  closeSuccessPopup: () => void;
}

// // Hardcoded project data - will be replaced with API endpoints later
// const initialProjects: Project[] = [
//   {
//     id: '1',
//     name: 'Wema Bank Job',
//     idTag: 'PRJ-001',
//     quantity: 150,
//     dateStarted: '2025-01-10',
//     workstations: [
//       { id: 'ws-1', name: 'Assembly', quantity: 12 },
//       { id: 'ws-2', name: 'Welding', quantity: 8 },
//     ],
//     status: 'Active',
//     lineOperator: 'Marvellous Adesanya',
//     createdDate: '12th January 2026',
//     confirmationDate: '12th January 2026',
//     currentStage: '1st stage of production',
//   },
//   {
//     id: '2',
//     name: 'Offshore Drilling Rig',
//     idTag: 'PRJ-002',
//     quantity: 75,
//     dateStarted: '2025-01-05',
//     workstations: [
//       { id: 'ws-3', name: 'Fabrication', quantity: 15 },
//       { id: 'ws-4', name: 'QC', quantity: 3 },
//     ],
//     status: 'In Progress',
//     lineOperator: 'John Doe',
//     createdDate: '5th January 2026',
//     confirmationDate: '5th January 2026',
//     currentStage: '2nd stage of production',
//   },
//   {
//     id: '3',
//     name: 'Solar Farm Installation',
//     idTag: 'PRJ-003',
//     quantity: 500,
//     dateStarted: '2024-12-15',
//     workstations: [
//       { id: 'ws-5', name: 'Electrical', quantity: 25 },
//       { id: 'ws-1', name: 'Assembly', quantity: 40 },
//     ],
//     status: 'Completed',
//     lineOperator: 'Jane Smith',
//     createdDate: '15th December 2025',
//     confirmationDate: '15th December 2025',
//     currentStage: 'Completed',
//   },
//   {
//     id: '4',
//     name: 'Highway Expansion',
//     idTag: 'PRJ-004',
//     quantity: 200,
//     dateStarted: '2025-01-18',
//     workstations: [
//       { id: 'ws-6', name: 'Concrete', quantity: 18 },
//       { id: 'ws-7', name: 'Paving', quantity: 22 },
//     ],
//     status: 'Active',
//     lineOperator: 'Mike Johnson',
//     createdDate: '18th January 2026',
//     confirmationDate: '18th January 2026',
//     currentStage: '1st stage of production',
//   },
//   {
//     id: '5',
//     name: 'Warehouse Automation',
//     idTag: 'PRJ-005',
//     quantity: 30,
//     dateStarted: '2025-01-12',
//     workstations: [
//       { id: 'ws-8', name: 'Robotics', quantity: 5 },
//       { id: 'ws-9', name: 'Software', quantity: 2 },
//     ],
//     status: 'On Hold',
//     lineOperator: 'Sarah Williams',
//     createdDate: '12th January 2026',
//     confirmationDate: '12th January 2026',
//     currentStage: 'On Hold',
//   },
//   {
//     id: '6',
//     name: 'Port Terminal Upgrade',
//     idTag: 'PRJ-006',
//     quantity: 120,
//     dateStarted: '2024-11-20',
//     workstations: [
//       { id: 'ws-10', name: 'Crane', quantity: 10 },
//       { id: 'ws-11', name: 'Logistics', quantity: 14 },
//     ],
//     status: 'Completed',
//     lineOperator: 'David Brown',
//     createdDate: '20th November 2025',
//     confirmationDate: '20th November 2025',
//     currentStage: 'Completed',
//   },
// ];

export const useProjectStore = create<ProjectStore>((set, get) => ({
  // Initial state
  isNewProjectOpen: false,
  createProjectDraft: null,
  isTransferOrderOpen: false,
  isStartJobPopupOpen: false,
  selectedProjectForStartJob: null,
  startJobPopupPosition: null,
  startJobActiveTab: 'All',
  startJobIncomingTransfers: [],
  startJobWorkstationId: undefined,
  startJobActionMode: 'station',
  projects: [], // Start with empty array, show loading instead of hardcoded data
  isLoadingProjects: false,
  projectsError: null,
  isCreatingProject: false,
  createProjectError: null,
  isSuccessPopupOpen: false,
  successPopupTitle: '',
  successPopupDescription: null,

  // Actions
  openNewProject: () => set({ isNewProjectOpen: true }),
  closeNewProject: () => set({ isNewProjectOpen: false }),
  saveCreateProjectDraft: (draft: CreateProjectDraft) =>
    set({ createProjectDraft: draft }),
  clearCreateProjectDraft: () => set({ createProjectDraft: null }),
  openTransferOrder: () => set({ isTransferOrderOpen: true }),
  closeTransferOrder: () =>
    set({ isTransferOrderOpen: false, selectedProjectForStartJob: null }),
  openStartJobPopup: (
    project: Project,
    event: React.MouseEvent,
    activeTab = 'All',
    incomingTransfers = [],
    workstationId?: string,
    actionMode: StartJobActionMode = 'station'
  ) => {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    set({
      isStartJobPopupOpen: true,
      selectedProjectForStartJob: project,
      startJobPopupPosition: {
        top: rect.bottom + 4,
        right: window.innerWidth - rect.right,
      },
      startJobActiveTab: activeTab,
      startJobIncomingTransfers: incomingTransfers,
      startJobWorkstationId: workstationId,
      startJobActionMode: actionMode,
    });
  },
  closeStartJobPopup: (preserveProjectForTransfer?: boolean) =>
    set({
      isStartJobPopupOpen: false,
      startJobPopupPosition: null,
      ...(preserveProjectForTransfer
        ? {}
        : {
            selectedProjectForStartJob: null,
            startJobActiveTab: 'All',
            startJobIncomingTransfers: [],
            startJobWorkstationId: undefined,
            startJobActionMode: 'station',
          }),
    }),
  setProjectForTransfer: (project: Project) =>
    set({ selectedProjectForStartJob: project }),
  openSuccessPopup: (title: string, description?: string) => {
    set({
      isSuccessPopupOpen: true,
      successPopupTitle: title,
      successPopupDescription: description || null,
    });
  },
  closeSuccessPopup: () => {
    set({
      isSuccessPopupOpen: false,
      successPopupTitle: '',
      successPopupDescription: null,
    });
  },
  getProjectById: (id: string) => {
    return get().projects.find((project) => project.id === id);
  },
  fetchProjects: async (token?: string, options?: FetchProjectsOptions) => {
    const force = options?.force === true;
    const queryOptions = projectsListQueryOptions(token);
    const cachedProjects = queryClient.getQueryData<ProjectApiResponse[]>(
      queryOptions.queryKey
    );

    if (!force && cachedProjects?.length) {
      const mappedProjects = sortProjectsNewestFirst(cachedProjects).map(
        mapApiProjectToProject
      );
      set({ projects: mappedProjects, isLoadingProjects: false, projectsError: null });
      void queryClient.prefetchQuery(queryOptions);
      return;
    }

    const showGlobalLoading = !force || get().projects.length === 0;
    set((state) => ({
      isLoadingProjects: showGlobalLoading ? true : state.isLoadingProjects,
      projectsError: null,
    }));

    try {
      if (force) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: projectKeys.lists() }),
          queryClient.invalidateQueries({
            queryKey: projectKeys.designNotStartedRoot(),
          }),
          queryClient.invalidateQueries({
            queryKey: projectKeys.pendingProductionRoot(),
          }),
          queryClient.invalidateQueries({ queryKey: projectKeys.pendingJobsRoot() }),
        ]);
      }

      const projectsArray = await queryClient.fetchQuery(queryOptions);
      const mappedProjects = sortProjectsNewestFirst(projectsArray).map(
        mapApiProjectToProject
      );

      set({ projects: mappedProjects, isLoadingProjects: false });
    } catch (error) {
      set({
        projectsError:
          error instanceof Error ? error.message : 'Failed to fetch projects',
        isLoadingProjects: false,
      });
      // Keep initial data on error
    }
  },
  createNewProject: async (data: CreateProjectRequest, token?: string) => {
    set({ isCreatingProject: true, createProjectError: null });
    try {
      const response = await createProject(data, token);
      const createdProject = response.project ?? response.data;

      if (createdProject) {
        const mappedProject = mapApiProjectToProject(createdProject);
        const listKey = projectsListQueryOptions(token).queryKey;

        queryClient.setQueryData<ProjectApiResponse[]>(
          listKey,
          (existing = []) =>
            sortProjectsNewestFirst([
              createdProject,
              ...existing.filter((project) => project._id !== createdProject._id),
            ])
        );
        queryClient.setQueryData(
          projectKeys.detail(createdProject._id, token),
          createdProject
        );

        set((state) => ({
          projects: [
            mappedProject,
            ...state.projects.filter((project) => project.id !== mappedProject.id),
          ],
          isNewProjectOpen: false,
          isCreatingProject: false,
          createProjectDraft: null,
        }));
      } else {
        await queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
        await get().fetchProjects(token, { force: true });
        set({
          isNewProjectOpen: false,
          isCreatingProject: false,
          createProjectDraft: null,
        });
      }

      // Close the popup, clear draft, and show success
      get().openSuccessPopup(
        'Created project successfully',
        'Your project has been created and is ready for production.'
      );
    } catch (error) {
      set({
        createProjectError:
          error instanceof Error ? error.message : 'Failed to create project',
        isCreatingProject: false,
      });
      throw error; // Re-throw so component can handle it
    }
  },
  deleteProjects: async (ids: string[], token?: string) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => deleteProject(id, token)));
      queryClient.setQueriesData<ProjectApiResponse[]>(
        { queryKey: projectKeys.lists() },
        (existing) =>
          Array.isArray(existing)
            ? existing.filter((project) => !ids.includes(project._id))
            : existing
      );
      set((state) => ({
        projects: state.projects.filter((p) => !ids.includes(p.id)),
      }));
      get().openSuccessPopup(
        'Deleted project(s)',
        ids.length === 1
          ? 'The project has been deleted.'
          : `${ids.length} projects have been deleted.`
      );
    } catch (error) {
      console.error('Error deleting projects:', error);
    }
  },
  updateProject: async (id: string, data: UpdateProjectRequest, token?: string) => {
    try {
      const response = await updateProject(id, data, token);
      if (response.project) {
        const updated = mapApiProjectToProject(response.project);
        queryClient.setQueriesData<ProjectApiResponse[]>(
          { queryKey: projectKeys.lists() },
          (existing) =>
            Array.isArray(existing)
              ? existing.map((project) =>
                  project._id === id ? response.project! : project
                )
              : existing
        );
        queryClient.setQueryData(
          projectKeys.detail(id, token),
          response.project
        );
        set((state) => ({
          projects: state.projects.map((p) => (p.id === id ? updated : p)),
        }));
      }
    } catch (error) {
      console.error('Error updating project:', error);
    }
  },
}));
