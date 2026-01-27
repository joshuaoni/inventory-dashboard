import { create } from 'zustand';

export interface Personnel {
  id: string;
  name: string;
  email: string;
  workstations: string[];
}

interface PersonnelStore {
  // State
  personnels: Personnel[];
}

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

export const usePersonnelStore = create<PersonnelStore>(() => ({
  // Initial state
  personnels: initialPersonnels,
}));
