// Export all stores from here
export { useProjectStore, type Project, type Workstation } from './projectStore';
export { useWorkstationStore, type WorkstationData } from './workstationStore';
export { usePersonnelStore, type Personnel } from './personnelStore';
export { useAuthStore } from './authStore';
export {
  useRecentItemsStore,
  type RecentWorkstation,
  type RecentProject,
} from './recentItemsStore';
