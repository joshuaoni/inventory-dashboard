import { create } from 'zustand';
import {
  fetchAllUsers,
  updateUserRole,
  type StationApiResponse,
  type UserApiResponse,
} from '../api/personnel';
import { deleteUserAccount } from '../api/auth';
import { queryClient } from '../queryClient';

export interface PersonnelStation {
  id: string;
  name: string;
  location?: string;
  category?: string;
  stationType?: string;
}

export interface Personnel {
  id: string;
  name: string;
  email: string;
  workstations: string[];
  /** Station IDs this person is assigned to (for filtering by workstation). */
  workstationIds: string[];
  role?: 'STAFF' | 'MANAGER' | 'ADMIN';
  department?: string;
  isActive?: boolean;
  isTeamLead?: boolean;
  teamLeadStations: PersonnelStation[];
}

const mapStationToPersonnelStation = (
  station: StationApiResponse,
): PersonnelStation | null => {
  const id = station.id ?? station._id;
  if (!id) return null;

  return {
    id,
    name: station.name || id,
    location: station.location,
    category: station.category,
    stationType: station.stationType,
  };
};

// Map API response to Personnel format
const mapApiUserToPersonnel = (apiUser: UserApiResponse): Personnel => {
  // Extract workstation names and IDs from API response
  const workstations: string[] = [];
  const workstationIds: string[] = [];
  if (apiUser.stations) {
    for (const station of apiUser.stations) {
      if (typeof station === 'string') {
        workstationIds.push(station);
        workstations.push(station);
      } else if (station && typeof station === 'object') {
        // Postgres/Prisma: { station: { id, name, ... } }
        const wrap = station as { station?: { id?: string; _id?: string; name?: string } };
        if (wrap.station && typeof wrap.station === 'object') {
          const st = wrap.station;
          const sid = st.id ?? st._id;
          if (sid) workstationIds.push(sid);
          workstations.push(st.name || sid || '');
          continue;
        }
        // Legacy Mongo: flat { _id, name }
        const s = station as { _id?: string; id?: string; name?: string };
        const sid = s._id ?? s.id;
        if (sid) workstationIds.push(sid);
        workstations.push(s.name || sid || '');
      }
    }
  }

  const teamLeadStations =
    apiUser.teamLeadStations
      ?.map(mapStationToPersonnelStation)
      .filter((station): station is PersonnelStation => Boolean(station)) ?? [];

  // Combine firstName and lastName into name
  const fullName =
    `${apiUser.firstName || ''} ${apiUser.lastName || ''}`.trim() ||
    apiUser.email;

  const userId = apiUser._id ?? apiUser.id ?? '';

  return {
    id: userId || apiUser.email,
    name: fullName,
    email: apiUser.email,
    workstations,
    workstationIds,
    role: apiUser.role,
    department:
      typeof apiUser.department === 'string'
        ? apiUser.department
        : apiUser.department?.name,
    isActive: apiUser.isActive,
    isTeamLead: apiUser.isTeamLead ?? false,
    teamLeadStations,
  };
};

export const personnelKeys = {
  all: ['personnels-all'] as const,
};

export function personnelsListQueryOptions(token?: string) {
  return {
    queryKey: token ? [...personnelKeys.all, token] as const : personnelKeys.all,
    queryFn: async (): Promise<Personnel[]> => {
      const response = await fetchAllUsers(token);
      return response.data.map(mapApiUserToPersonnel);
    },
  };
}

interface PersonnelStore {
  // State
  personnels: Personnel[];
  isLoadingPersonnels: boolean;
  personnelsError: string | null;
  isDeletePopupOpen: boolean;
  selectedPersonnelForDelete: Personnel | null;
  isUpdateRolePopupOpen: boolean;
  selectedPersonnelForUpdateRole: Personnel | null;
  isAssignWorkstationPopupOpen: boolean;
  selectedPersonnelForAssignWorkstation: Personnel | null;
  isAssignTeamLeadPopupOpen: boolean;
  selectedPersonnelForAssignTeamLead: Personnel | null;
  isUnassignTeamLeadPopupOpen: boolean;
  selectedPersonnelForUnassignTeamLead: Personnel | null;
  isSuccessPopupOpen: boolean;
  successPopupTitle: string;
  successPopupDescription: string | null;
  isBulkDeletePopupOpen: boolean;
  bulkDeletePersonnelIds: string[];
  isBulkUpdateRolePopupOpen: boolean;
  bulkUpdateRolePersonnelIds: string[];

  // Actions
  fetchPersonnels: (token?: string, forceRefresh?: boolean) => Promise<void>;
  deletePersonnel: (userId: string, token?: string) => Promise<void>;
  openDeletePopup: (personnel: Personnel) => void;
  closeDeletePopup: () => void;
  openUpdateRolePopup: (personnel: Personnel) => void;
  closeUpdateRolePopup: () => void;
  openAssignWorkstationPopup: (personnel: Personnel) => void;
  closeAssignWorkstationPopup: () => void;
  openAssignTeamLeadPopup: (personnel: Personnel) => void;
  closeAssignTeamLeadPopup: () => void;
  openUnassignTeamLeadPopup: (personnel: Personnel) => void;
  closeUnassignTeamLeadPopup: () => void;
  openSuccessPopup: (title: string, description?: string) => void;
  closeSuccessPopup: () => void;
  openBulkDeletePopup: (ids: string[]) => void;
  closeBulkDeletePopup: () => void;
  openBulkUpdateRolePopup: (ids: string[]) => void;
  closeBulkUpdateRolePopup: () => void;
  bulkDeletePersonnels: (ids: string[], token?: string) => Promise<void>;
  bulkUpdateRoles: (ids: string[], role: string, token?: string) => Promise<void>;
}

export const usePersonnelStore = create<PersonnelStore>((set, get) => ({
  // Initial state
  personnels: [], // Start with empty array, show loading instead of hardcoded data
  isLoadingPersonnels: false,
  personnelsError: null,
  isDeletePopupOpen: false,
  selectedPersonnelForDelete: null,
  isUpdateRolePopupOpen: false,
  selectedPersonnelForUpdateRole: null,
  isAssignWorkstationPopupOpen: false,
  selectedPersonnelForAssignWorkstation: null,
  isAssignTeamLeadPopupOpen: false,
  selectedPersonnelForAssignTeamLead: null,
  isUnassignTeamLeadPopupOpen: false,
  selectedPersonnelForUnassignTeamLead: null,
  isSuccessPopupOpen: false,
  successPopupTitle: '',
  successPopupDescription: null,
  isBulkDeletePopupOpen: false,
  bulkDeletePersonnelIds: [],
  isBulkUpdateRolePopupOpen: false,
  bulkUpdateRolePersonnelIds: [],

  // Actions
  openBulkDeletePopup: (ids) => set({ isBulkDeletePopupOpen: true, bulkDeletePersonnelIds: ids }),
  closeBulkDeletePopup: () => set({ isBulkDeletePopupOpen: false, bulkDeletePersonnelIds: [] }),
  openBulkUpdateRolePopup: (ids) => set({ isBulkUpdateRolePopupOpen: true, bulkUpdateRolePersonnelIds: ids }),
  closeBulkUpdateRolePopup: () => set({ isBulkUpdateRolePopupOpen: false, bulkUpdateRolePersonnelIds: [] }),
  bulkDeletePersonnels: async (ids, token) => {
    await Promise.all(ids.map((id) => deleteUserAccount(id, token)));
    queryClient.setQueriesData<Personnel[]>(
      { queryKey: personnelKeys.all },
      (existing) => existing?.filter((p) => !ids.includes(p.id)),
    );
    set((state) => ({
      personnels: state.personnels.filter((p) => !ids.includes(p.id)),
    }));
  },
  bulkUpdateRoles: async (ids, role, token) => {
    await Promise.all(
      ids.map((id) => updateUserRole(id, role as 'STAFF' | 'MANAGER' | 'ADMIN', token)),
    );
  },
  openDeletePopup: (personnel: Personnel) => {
    set({ isDeletePopupOpen: true, selectedPersonnelForDelete: personnel });
  },
  closeDeletePopup: () => {
    set({ isDeletePopupOpen: false, selectedPersonnelForDelete: null });
  },
  openUpdateRolePopup: (personnel: Personnel) => {
    set({
      isUpdateRolePopupOpen: true,
      selectedPersonnelForUpdateRole: personnel,
    });
  },
  closeUpdateRolePopup: () => {
    set({ isUpdateRolePopupOpen: false, selectedPersonnelForUpdateRole: null });
  },
  openAssignWorkstationPopup: (personnel: Personnel) => {
    set({
      isAssignWorkstationPopupOpen: true,
      selectedPersonnelForAssignWorkstation: personnel,
    });
  },
  closeAssignWorkstationPopup: () => {
    set({
      isAssignWorkstationPopupOpen: false,
      selectedPersonnelForAssignWorkstation: null,
    });
  },
  openAssignTeamLeadPopup: (personnel: Personnel) => {
    set({
      isAssignTeamLeadPopupOpen: true,
      selectedPersonnelForAssignTeamLead: personnel,
    });
  },
  closeAssignTeamLeadPopup: () => {
    set({
      isAssignTeamLeadPopupOpen: false,
      selectedPersonnelForAssignTeamLead: null,
    });
  },
  openUnassignTeamLeadPopup: (personnel: Personnel) => {
    set({
      isUnassignTeamLeadPopupOpen: true,
      selectedPersonnelForUnassignTeamLead: personnel,
    });
  },
  closeUnassignTeamLeadPopup: () => {
    set({
      isUnassignTeamLeadPopupOpen: false,
      selectedPersonnelForUnassignTeamLead: null,
    });
  },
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
  fetchPersonnels: async (token?: string, forceRefresh = false) => {
    const queryOptions = personnelsListQueryOptions(token);
    const cachedPersonnels = queryClient.getQueryData<Personnel[]>(
      queryOptions.queryKey,
    );

    if (!forceRefresh && cachedPersonnels?.length) {
      set({
        personnels: cachedPersonnels,
        isLoadingPersonnels: false,
        personnelsError: null,
      });
      void queryClient
        .fetchQuery({ ...queryOptions, staleTime: 1000 * 60 * 5 })
        .then((fresh) => {
          set({ personnels: fresh, personnelsError: null });
        })
        .catch((error) => {
          set({
            personnelsError:
              error instanceof Error ? error.message : 'Failed to fetch personnels',
          });
        });
      return;
    }

    const hasVisibleData = get().personnels.length > 0 || !!cachedPersonnels?.length;
    set({ isLoadingPersonnels: !hasVisibleData, personnelsError: null });
    try {
      if (forceRefresh) {
        await queryClient.invalidateQueries({
          queryKey: queryOptions.queryKey,
          exact: true,
        });
      }

      const mappedPersonnels = await queryClient.fetchQuery(queryOptions);
      set({
        personnels: mappedPersonnels,
        isLoadingPersonnels: false,
      });
    } catch (error) {
      set({
        personnelsError:
          error instanceof Error ? error.message : 'Failed to fetch personnels',
        isLoadingPersonnels: false,
      });
      // Keep initial data on error
    }
  },
  deletePersonnel: async (userId: string, token?: string) => {
    try {
      await deleteUserAccount(userId, token);
      queryClient.setQueriesData<Personnel[]>(
        { queryKey: personnelKeys.all },
        (existing) => existing?.filter((p) => p.id !== userId),
      );
      set((state) => ({
        personnels: state.personnels.filter((p) => p.id !== userId),
      }));
    } catch (error) {
      throw error;
    }
  },
}));
