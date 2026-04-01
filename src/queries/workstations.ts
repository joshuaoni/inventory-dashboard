/**
 * Re-export workstation types for React Query hooks.
 * Do not `export interface WorkstationData` in a file that also imports `WorkstationData` from here.
 */
export type { WorkstationData } from '../store/workstationStore';
export { toWorkstationData } from '../store/workstationStore';
