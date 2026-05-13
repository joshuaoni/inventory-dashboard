export interface DateRange {
  startDate: Date;
  endDate: Date;
  label: string;
}

export type KpiVariant = 'blue' | 'red' | 'amber' | 'green';

export const KPI_VARIANT_STYLES: Record<
  KpiVariant,
  { bg: string; border: string; value: string }
> = {
  blue:  { bg: '#EDF4FF', border: '#8DBEFF', value: '#1652C0' },
  red:   { bg: '#FEF0F0', border: '#F59494', value: '#A02020' },
  amber: { bg: '#FFF9EC', border: '#F7D572', value: '#A6720E' },
  green: { bg: '#ECFAF2', border: '#FFFFFF', value: '#0C784A' },
};

export interface ProjectStatusBar {
  key: string;
  label: string;
  color: string;
}

export const PROJECT_STATUS_BARS: ProjectStatusBar[] = [
  { key: 'NOT_STARTED',       label: 'Not Started',        color: '#1447E6' },
  { key: 'IN_PROGRESS',       label: 'In progress',        color: '#E8A838' },
  { key: 'DESIGN_COMPLETED',  label: 'Design Completed',   color: '#5CB882' },
  { key: 'PRODUCTION_READY',  label: 'Production Ready',   color: '#4A7BDF' },
  { key: 'PRODUCTION_DONE',   label: 'Production Done',    color: '#9B8ED0' },
  { key: 'COMPLETED',         label: 'Completed',          color: '#D4735E' },
  { key: 'DELIVERED',         label: 'Delivered',          color: '#6B7A8A' },
];

export interface ApprovalSummaryItem {
  label: string;
  count: number;
  color: string;
}

export type WorkDistributionSort = 'most-active' | 'least-active' | 'alphabetical';
