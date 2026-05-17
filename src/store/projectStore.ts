import { create } from "zustand";
import {
  createProject,
  updateProject,
  deleteProject,
  type ProjectApiResponse,
  type CreateProjectRequest,
  type UpdateProjectRequest,
  type ProjectComponentOption,
  type DesignWorkflowMode,
} from "../api/projects";
import { queryClient } from "../queryClient";
import { projectKeys, projectsListQueryOptions } from "../queries/projects";
import { useAuthStore } from "./authStore";
import { formatDateOnly, formatDateTimeShort } from "../utils/dateFormat";
import {
  mapApiProjectStatusToDisplay,
  type ProjectDisplayStatus,
} from "../utils/projectStatus";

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
  /** Assigned staff IDs (ObjectId strings). Use for permission checks; `assignedTo` has display names. */
  assignedToIds?: string[];
  /** Workstation end/due date (display). */
  dueDate?: string;
  startDate?: string;
  estimatedDays?: number;
  /** StationDesignStatus from API when present (design workflow). */
  designStatus?: string;
  /** Reviewer's comment when design was rejected. */
  reviewComment?: string;
}

export interface Project {
  id: string;
  name: string;
  idTag: string;
  quantity: number;
  /** Quantity physically at a specific station (populated by workstation dashboard endpoint). */
  quantityAtStation?: number;
  quantityOrdered?: number;
  quantityProduced?: number;
  quantityDelivered?: number;
  /** Tag: PROTOTYPE or MASS_PRODUCTION */
  projectTag?: "PROTOTYPE" | "MASS_PRODUCTION";
  /** Components tag: UV Print/Sticker, Nameplate, Box, Carton, Acrylic */
  components?: string[];
  dateStarted: string;
  workstations: Workstation[];
  status: ProjectDisplayStatus;
  /** Project deadline / end date (display). */
  deadline?: string;
  /** ISO deadline for comparison (e.g. past-due styling). */
  rawDeadline?: string;
  /** Project start date (ISO for form inputs). */
  rawStartDate?: string;
  // Additional fields for project overview / edit
  description?: string;
  projectType?: "INTERNAL" | "CLIENT";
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

export type StartJobActionMode = "station" | "design-project";

/** Pass `{ force: true }` after mutations so the list refetches from the server instead of reusing cached React Query data. */
export type FetchProjectsOptions = { force?: boolean };

// Map API response to Project format
export const mapApiProjectToProject = (
  apiProject: ProjectApiResponse,
): Project => {
  // Extract workstations from API response (backend returns them in global display order)
  const workstations: Workstation[] = apiProject.stations
    ? apiProject.stations
        .map((station) => {
          const stationId =
            typeof station.station === "string"
              ? station.station
              : String(station.station?._id ?? "");
          const stationName =
            typeof station.station === "object" &&
            station.station !== null &&
            "name" in station.station
              ? String((station.station as { name?: string }).name ?? "")
              : "";
          const quantity = station.quantity ?? 0;
          // Support both legacy `assignedTo` (user objects directly on station) and
          // Prisma `assignees` (join rows: [{ user: {...} }]).
          type UserShape = { id?: string; _id?: string; firstName?: string; lastName?: string; email?: string };
          const assignedToRaw = station.assignedTo;
          const assigneesRaw = station.assignees;
          let assignedToItems: UserShape[];
          if (Array.isArray(assignedToRaw) && assignedToRaw.length > 0) {
            assignedToItems = assignedToRaw;
          } else if (Array.isArray(assigneesRaw)) {
            assignedToItems = assigneesRaw.map((a) => a.user).filter(Boolean);
          } else {
            assignedToItems = [];
          }
          const assignedTo: string[] = assignedToItems
            .map((u: UserShape) => {
              const name = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim();
              return name || (u.email ?? "");
            })
            .filter(Boolean);
          const assignedToIds: string[] = assignedToItems
            .map((u: UserShape) => u._id?.toString() ?? u.id?.toString() ?? null)
            .filter((id): id is string => id !== null);
          const dueDate = station.dueDate ?? undefined;
          const startDate = station.startDate ?? undefined;
          const st = station as { inProgressQuantity?: number; incomingQuantity?: number; estimatedDays?: number; reviewComment?: string; station: typeof station.station };
          const stationObj =
            typeof station.station === "object" && station.station != null
              ? station.station as { teamLead?: unknown; stationType?: string; teamLeads?: unknown[] }
              : null;
          const teamLead = stationObj?.teamLead;
          const teamLeadName =
            teamLead != null && typeof teamLead === "object" && "firstName" in teamLead
              ? `${(teamLead as { firstName?: string; lastName?: string }).firstName ?? ""} ${(teamLead as { firstName?: string; lastName?: string }).lastName ?? ""}`.trim() || undefined
              : undefined;
          return {
            id: stationId,
            name: stationName || "Unknown Station",
            ...(stationObj?.stationType && {
              stationType: stationObj.stationType,
            }),
            quantity,
            ...(st.inProgressQuantity != null && {
              inProgressQuantity: st.inProgressQuantity,
            }),
            ...(st.incomingQuantity != null && {
              incomingQuantity: st.incomingQuantity,
            }),
            ...(teamLeadName && { teamLeadName }),
            ...(assignedTo.length > 0 && { assignedTo }),
            ...(assignedToIds.length > 0 && { assignedToIds }),
            ...(dueDate && { dueDate }),
            ...(startDate && { startDate }),
            ...(st.estimatedDays != null && {
              estimatedDays: st.estimatedDays,
            }),
            ...(station.designStatus != null && {
              designStatus: String(station.designStatus).toUpperCase(),
            }),
            ...(st.reviewComment != null && {
              reviewComment: String(st.reviewComment),
            }),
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
    const words = name.split(" ").filter((w) => w.length > 0);
    const initials = words
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 3);
    const num = id.slice(-3).toUpperCase();
    return `PRJ-${initials || "PRO"}${num}`;
  };

  const determineStatus = (): ProjectDisplayStatus => {
    const base = mapApiProjectStatusToDisplay(apiProject.status);
    // Archived and On Hold always take precedence
    if (base === 'Archived' || base === 'On Hold') return base;
    if ((apiProject as { productionRequired?: boolean }).productionRequired === true) {
      return 'Production Ready';
    }
    return base;
  };

  const dateStarted = apiProject.startDate ?? apiProject.createdAt ?? "";
  const createdByName =
    apiProject.createdBy && typeof apiProject.createdBy === "object"
      ? `${apiProject.createdBy.firstName ?? ""} ${apiProject.createdBy.lastName ?? ""}`.trim()
      : undefined;

  // Prefer explicit project.quantity from API; if missing or zero, fall back to sum of station quantities
  const totalQuantityFromApi =
    typeof apiProject.quantity === "number" ? apiProject.quantity : 0;
  const totalQuantityFromStations =
    workstations.length > 0
      ? workstations.reduce((sum, ws) => sum + (ws.quantity || 0), 0)
      : 0;

  const mappedQuantity =
    totalQuantityFromApi > 0 ? totalQuantityFromApi : totalQuantityFromStations;

  // The dashboard API returns `id` instead of `_id`; fall back so projects aren't all mapped to undefined.
  const projectId = apiProject._id ?? (apiProject as any).id ?? "";
  return {
    id: projectId,
    name: apiProject.projectName || projectId,
    idTag:
      apiProject.projectCode ||
      generateIdTag(apiProject.projectName || "", projectId),
    quantity: mappedQuantity,
    ...(typeof apiProject.quantityAtStation === "number" && {
      quantityAtStation: apiProject.quantityAtStation,
    }),
    quantityOrdered: apiProject.quantityOrdered ?? mappedQuantity,
    quantityProduced: apiProject.quantityProduced ?? 0,
    quantityDelivered: apiProject.quantityDelivered ?? 0,
    projectTag:
      apiProject.projectTag === "PROTOTYPE" ||
      apiProject.projectTag === "MASS_PRODUCTION"
        ? apiProject.projectTag
        : apiProject.tags?.projectTag === "PROTOTYPE" ||
            apiProject.tags?.projectTag === "MASS_PRODUCTION"
          ? apiProject.tags.projectTag
          : undefined,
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
      typeof apiProject.deadline === "string" ? apiProject.deadline : undefined,
    rawStartDate:
      typeof apiProject.startDate === "string"
        ? apiProject.startDate
        : undefined,
    description: apiProject.description,
    projectType:
      apiProject.projectType === "CLIENT" ||
      apiProject.projectType === "INTERNAL"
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
    currentStage: "1st stage of production", // Default, can be calculated based on stations
    rawCreatedAt: apiProject.createdAt,
    designStarted: apiProject.designStarted === true,
    productionRequired:
      (apiProject as { productionRequired?: boolean }).productionRequired ===
      true,
    designWorkflowMode:
      apiProject.designWorkflowMode === "INDEPENDENT"
        ? "INDEPENDENT"
        : apiProject.designWorkflowMode === "TRANSFER_REQUIRED"
          ? "TRANSFER_REQUIRED"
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
  attemptedStep?: number | null;
  /** When creating a design project with multiple design stations. */
  designWorkflowMode?: DesignWorkflowMode;
}

interface ProjectStore {
  // State
  isNewProjectOpen: boolean;
  editProjectModalProject: Project | null;
  editProjectOnAfterSave: (() => void | Promise<void>) | null;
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
  isErrorPopupOpen: boolean;
  errorPopupTitle: string;
  errorPopupDescription: string | null;

  // Actions
  openEditProjectModal: (project: Project, onAfterSave?: () => void | Promise<void>) => void;
  closeEditProjectModal: () => void;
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
    actionMode?: StartJobActionMode,
  ) => void;
  closeStartJobPopup: (preserveProjectForTransfer?: boolean) => void;
  setProjectForTransfer: (project: Project) => void;
  getProjectById: (id: string) => Project | undefined;
  fetchProjects: (
    token?: string,
    options?: FetchProjectsOptions,
  ) => Promise<void>;
  createNewProject: (
    data: CreateProjectRequest,
    token?: string,
  ) => Promise<void>;
  deleteProjects: (ids: string[], token?: string) => Promise<void>;
  updateProject: (
    id: string,
    data: UpdateProjectRequest,
    token?: string,
  ) => Promise<void>;
  openSuccessPopup: (title: string, description?: string) => void;
  closeSuccessPopup: () => void;
  openErrorPopup: (title: string, description?: string) => void;
  closeErrorPopup: () => void;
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
  editProjectModalProject: null,
  editProjectOnAfterSave: null,
  createProjectDraft: null,
  isTransferOrderOpen: false,
  isStartJobPopupOpen: false,
  selectedProjectForStartJob: null,
  startJobPopupPosition: null,
  startJobActiveTab: "All",
  startJobIncomingTransfers: [],
  startJobWorkstationId: undefined,
  startJobActionMode: "station",
  projects: [], // Start with empty array, show loading instead of hardcoded data
  isLoadingProjects: false,
  projectsError: null,
  isCreatingProject: false,
  createProjectError: null,
  isSuccessPopupOpen: false,
  successPopupTitle: "",
  successPopupDescription: null,
  isErrorPopupOpen: false,
  errorPopupTitle: "",
  errorPopupDescription: null,

  // Actions
  openEditProjectModal: (project, onAfterSave) =>
    set({ editProjectModalProject: project, editProjectOnAfterSave: onAfterSave ?? null }),
  closeEditProjectModal: () =>
    set({ editProjectModalProject: null, editProjectOnAfterSave: null }),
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
    activeTab = "All",
    incomingTransfers = [],
    workstationId?: string,
    actionMode: StartJobActionMode = "station",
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
            startJobActiveTab: "All",
            startJobIncomingTransfers: [],
            startJobWorkstationId: undefined,
            startJobActionMode: "station",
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
      successPopupTitle: "",
      successPopupDescription: null,
    });
  },
  openErrorPopup: (title: string, description?: string) => {
    set({
      isErrorPopupOpen: true,
      errorPopupTitle: title,
      errorPopupDescription: description || null,
    });
  },
  closeErrorPopup: () => {
    set({
      isErrorPopupOpen: false,
      errorPopupTitle: "",
      errorPopupDescription: null,
    });
  },
  getProjectById: (id: string) => {
    return get().projects.find((project) => project.id === id);
  },
  fetchProjects: async (token?: string, options?: FetchProjectsOptions) => {
    set({ isLoadingProjects: true, projectsError: null });
    try {
      const profile = useAuthStore.getState().currentUserProfile;
      const mappedProjects = await queryClient.fetchQuery({
        ...projectsListQueryOptions(token, profile?.role, profile?.id),
        ...(options?.force && { staleTime: 0 }),
      });

      set({ projects: mappedProjects, isLoadingProjects: false });
    } catch (error) {
      set({
        projectsError:
          error instanceof Error ? error.message : "Failed to fetch projects",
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

      // Refetch first so the list is up to date before the popup closes and the
      // table re-renders. The create response returns stations as bare IDs so we
      // always need a real server round-trip to get populated station names.
      await get().fetchProjects(token, { force: true });

      if (createdProject) {
        queryClient.setQueryData(
          projectKeys.detail(createdProject._id),
          createdProject,
        );
      }

      set({
        isNewProjectOpen: false,
        isCreatingProject: false,
        createProjectDraft: null,
      });

      // Close the popup, clear draft, and show success
      get().openSuccessPopup(
        "Project Created",
        "Your project has been created successfully.",
      );
    } catch (error) {
      set({
        createProjectError:
          error instanceof Error ? error.message : "Failed to create project",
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
            : existing,
      );
      set((state) => ({
        projects: state.projects.filter((p) => !ids.includes(p.id)),
      }));
      queryClient.setQueryData<Project[]>(projectKeys.all, (existing) => {
        if (!existing) return existing;
        return existing.filter((p) => !ids.includes(p.id));
      });
      get().openSuccessPopup(
        "Deleted project(s)",
        ids.length === 1
          ? "The project has been deleted."
          : `${ids.length} projects have been deleted.`,
      );
    } catch (error) {
      console.error("Error deleting projects:", error);
    }
  },
  updateProject: async (
    id: string,
    data: UpdateProjectRequest,
    token?: string,
  ) => {
    try {
      const response = await updateProject(id, data, token);
      if (response.project) {
        const updated = mapApiProjectToProject(response.project);
        queryClient.setQueriesData<ProjectApiResponse[]>(
          { queryKey: projectKeys.lists() },
          (existing) =>
            Array.isArray(existing)
              ? existing.map((project) =>
                  project._id === id ? response.project! : project,
                )
              : existing,
        );
        queryClient.setQueryData(
          projectKeys.detail(id),
          response.project,
        );
        set((state) => ({
          projects: state.projects.map((p) => (p.id === id ? updated : p)),
        }));
        queryClient.setQueryData<Project[]>(projectKeys.all, (existing) => {
          if (!existing) return existing;
          return existing.map((p) => (p.id === id ? updated : p));
        });
        // Invalidate the pending-pause-requests query so the Pending Approvals
        // page re-fetches and shows the updated assignee immediately.
        queryClient.invalidateQueries({
          queryKey: projectKeys.pauseRequests(),
        });
      }
    } catch (error) {
      console.error("Error updating project:", error);
    }
  },
}));
