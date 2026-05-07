/**
 * Maps backend `project.status` (uppercase enums) to UI labels used in tables and badges.
 */
export const PROJECT_DISPLAY_STATUSES = [
  'Not Started',
  'In Progress',
  'Design Done',
  'Design Completed',
  'Production Ready',
  'Production done',
  'Completed',
  'On Hold',
  'Delivered',
  'Archived',
] as const;

export type ProjectDisplayStatus = (typeof PROJECT_DISPLAY_STATUSES)[number];

export function mapApiProjectStatusToDisplay(
  status: string | undefined | null
): ProjectDisplayStatus {
  const raw = (status ?? '').toUpperCase();
  if (raw === 'NOT_STARTED') return 'Not Started';
  if (raw === 'ACTIVE') return 'In Progress';
  if (raw === 'COMPLETED') return 'Completed';
  if (raw === 'PAUSED') return 'On Hold';
  if (raw === 'PENDING') return 'In Progress';
  if (raw === 'DESIGN_DONE') return 'Design Done';
  if (raw === 'DESIGN_COMPLETED') return 'Design Completed';
  if (raw === 'PRODUCTION_DONE') return 'Production done';
  if (raw === 'DELIVERED') return 'Delivered';
  if (raw === 'ARCHIVED') return 'Archived';
  return 'In Progress';
}

/** Chip / row label when showing raw API status (e.g. admin lists). */
export function formatProjectStatusForChip(status: string | undefined | null): string {
  return mapApiProjectStatusToDisplay(status);
}

export function projectStatusChipColorFromApi(status: string | undefined | null): string {
  const raw = (status ?? '').toUpperCase();
  if (raw === 'NOT_STARTED') return '#94A3B8';
  if (raw === 'ACTIVE') return '#E8A838';
  if (raw === 'PENDING') return '#E8A838';
  if (raw === 'DESIGN_DONE') return '#7C3AED';
  if (raw === 'DESIGN_COMPLETED') return '#6D28D9';
  if (raw === 'COMPLETED') return '#5CB882';
  if (raw === 'PAUSED') return '#E07070';
  if (raw === 'PRODUCTION_DONE') return '#B45309';
  if (raw === 'DELIVERED') return '#059669';
  if (raw === 'ARCHIVED') return '#6B7280';
  if (raw === 'PRODUCTION_READY') return '#0891B2';
  return '#94A3B8';
}
