import { create } from 'zustand';
import { fetchAllUsers, type UserApiResponse } from '../api/personnel';

export interface Personnel {
  id: string;
  name: string;
  email: string;
  workstations: string[];
  role?: 'STAFF' | 'MANAGER' | 'ADMIN';
  department?: string;
  isActive?: boolean;
}

// Map API response to Personnel format
const mapApiUserToPersonnel = (apiUser: UserApiResponse): Personnel => {
  // Extract workstation names from API response
  const workstations: string[] = apiUser.stations
    ? apiUser.stations.map((station) => {
        if (typeof station === 'string') {
          return station;
        }
        return station.name || '';
      })
    : [];

  // Combine firstName and lastName into name
  const fullName = `${apiUser.firstName || ''} ${apiUser.lastName || ''}`.trim() || apiUser.email;

  return {
    id: apiUser._id,
    name: fullName,
    email: apiUser.email,
    workstations,
    role: apiUser.role,
    department:
      typeof apiUser.department === 'string'
        ? apiUser.department
        : apiUser.department?.name,
    isActive: apiUser.isActive,
  };
};

// Hardcoded personnel data - will be replaced with API endpoints later
const initialPersonnels: Personnel[] = [
  {
    id: '1',
    name: 'Marvellous Adesanya',
    email: 'marvellous.adesanya@meta4.com',
    workstations: ['Printing Station', 'Assembly Station'],
  },
  {
    id: '2',
    name: 'Moyin Oyelohunnu',
    email: 'moyin.oyelohunnu@meta4.com',
    workstations: ['Printing Station', 'QC Station'],
  },
  {
    id: '3',
    name: 'John Doe',
    email: 'john.doe@meta4.com',
    workstations: ['Assembly Station', 'Welding Station'],
  },
  {
    id: '4',
    name: 'Jane Smith',
    email: 'jane.smith@meta4.com',
    workstations: ['Welding Station'],
  },
  {
    id: '5',
    name: 'Mike Johnson',
    email: 'mike.johnson@meta4.com',
    workstations: ['Fabrication Station', 'QC Station'],
  },
  {
    id: '6',
    name: 'Sarah Williams',
    email: 'sarah.williams@meta4.com',
    workstations: ['QC Station', 'Electrical Station'],
  },
  {
    id: '7',
    name: 'David Brown',
    email: 'david.brown@meta4.com',
    workstations: ['Electrical Station'],
  },
  {
    id: '8',
    name: 'Emily Davis',
    email: 'emily.davis@meta4.com',
    workstations: ['Printing Station', 'Assembly Station', 'Welding Station'],
  },
];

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
  isSuccessPopupOpen: boolean;
  successPopupTitle: string;
  successPopupDescription: string | null;

  // Actions
  fetchPersonnels: () => Promise<void>;
  openDeletePopup: (personnel: Personnel) => void;
  closeDeletePopup: () => void;
  openUpdateRolePopup: (personnel: Personnel) => void;
  closeUpdateRolePopup: () => void;
  openAssignWorkstationPopup: (personnel: Personnel) => void;
  closeAssignWorkstationPopup: () => void;
  openSuccessPopup: (title: string, description?: string) => void;
  closeSuccessPopup: () => void;
}

export const usePersonnelStore = create<PersonnelStore>((set) => ({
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
  isSuccessPopupOpen: false,
  successPopupTitle: '',
  successPopupDescription: null,

  // Actions
  openDeletePopup: (personnel: Personnel) => {
    set({ isDeletePopupOpen: true, selectedPersonnelForDelete: personnel });
  },
  closeDeletePopup: () => {
    set({ isDeletePopupOpen: false, selectedPersonnelForDelete: null });
  },
  openUpdateRolePopup: (personnel: Personnel) => {
    set({ isUpdateRolePopupOpen: true, selectedPersonnelForUpdateRole: personnel });
  },
  closeUpdateRolePopup: () => {
    set({ isUpdateRolePopupOpen: false, selectedPersonnelForUpdateRole: null });
  },
  openAssignWorkstationPopup: (personnel: Personnel) => {
    set({ isAssignWorkstationPopupOpen: true, selectedPersonnelForAssignWorkstation: personnel });
  },
  closeAssignWorkstationPopup: () => {
    set({ isAssignWorkstationPopupOpen: false, selectedPersonnelForAssignWorkstation: null });
  },
  openSuccessPopup: (title: string, description?: string) => {
    set({ isSuccessPopupOpen: true, successPopupTitle: title, successPopupDescription: description || null });
  },
  closeSuccessPopup: () => {
    set({ isSuccessPopupOpen: false, successPopupTitle: '', successPopupDescription: null });
  },
  fetchPersonnels: async () => {
    set({ isLoadingPersonnels: true, personnelsError: null });
    try {
      const response = await fetchAllUsers();
      // Map API users to Personnel format
      const mappedPersonnels = response.data.map(mapApiUserToPersonnel);
      set({
        personnels: mappedPersonnels,
        isLoadingPersonnels: false,
      });
    } catch (error) {
      set({
        personnelsError:
          error instanceof Error
            ? error.message
            : 'Failed to fetch personnels',
        isLoadingPersonnels: false,
      });
      // Keep initial data on error
    }
  },
}));
