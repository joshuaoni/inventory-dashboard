import type { Project } from '../store/projectStore';

export const EXPORT_PROJECT_HEADERS = [
  'Project ID',
  'Project code',
  'Name',
  'Status',
  'Quantity',
  'Project type',
  'Project tag',
  'Components',
  'Client name',
  'Deadline',
  'Start date',
  'Workstations',
  'Created by',
  'Created',
  'Description',
] as const;

function projectRow(p: Project): string[] {
  const wsLine = p.workstations
    .map((w) => {
      const q = w.quantity != null ? ` (qty ${w.quantity})` : '';
      return `${w.name}${q}`;
    })
    .join('; ');
  return [
    p.id,
    p.idTag,
    p.name,
    p.status,
    String(p.quantity),
    p.projectType ?? '',
    p.projectTag ?? '',
    (p.components ?? []).join('; '),
    p.clientName ?? '',
    p.deadline ?? '',
    p.rawStartDate?.slice(0, 10) ?? p.dateStarted ?? '',
    wsLine,
    p.createdBy ?? '',
    p.createdDate ?? '',
    p.description ?? '',
  ];
}

export function getProjectsExportTable(projects: Project[]): {
  headers: string[];
  rows: string[][];
} {
  return {
    headers: [...EXPORT_PROJECT_HEADERS],
    rows: projects.map(projectRow),
  };
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportFilenameBase(filenameSlug: string): string {
  const date = new Date().toISOString().slice(0, 10);
  return `projects-${filenameSlug}-${date}`;
}

/** UTF-8 CSV with BOM for Excel. */
export function downloadProjectsCsv(
  projects: Project[],
  filenameSlug: string
): void {
  const { headers, rows } = getProjectsExportTable(projects);
  const lines = [
    headers.map((h) => escapeCsvCell(h)).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  const bom = '\ufeff';
  const csv = bom + lines.join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${exportFilenameBase(filenameSlug)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function downloadProjectsXlsx(
  projects: Project[],
  filenameSlug: string
): Promise<void> {
  const XLSX = await import('xlsx');
  const { headers, rows } = getProjectsExportTable(projects);
  const aoa = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Projects');
  XLSX.writeFile(wb, `${exportFilenameBase(filenameSlug)}.xlsx`);
}

export async function downloadProjectsPdf(
  projects: Project[],
  filenameSlug: string
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const { headers, rows } = getProjectsExportTable(projects);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  autoTable(doc, {
    head: [headers],
    body: rows,
    styles: { fontSize: 6, cellPadding: 0.8, overflow: 'linebreak' },
    headStyles: {
      fillColor: [17, 23, 35],
      textColor: 255,
      fontStyle: 'bold',
    },
    margin: { top: 10, right: 6, bottom: 10, left: 6 },
    tableWidth: 'auto',
    showHead: 'everyPage',
    horizontalPageBreak: true,
    horizontalPageBreakRepeat: 0,
  });

  doc.save(`${exportFilenameBase(filenameSlug)}.pdf`);
}
