import { useMemo, useState } from 'react';
import { Box, Text, useBreakpointValue } from '@chakra-ui/react';
import { TabShell } from '../../ui/TabShell';
import { GroupTab, type TransferTimelineTabsProps } from '../../ui/GroupTab';
import { TimelineBox } from './TimelineBox';
import type { Project, Workstation } from '../../../store/projectStore';
import { useWorkstationStore } from '../../../store/workstationStore';

/** Minimal station row for design vs production (store or query shapes). */
type WorkstationCategoryMeta = Readonly<{ id: string; category?: string }>;
import { formatDateOnly } from '../../../utils/dateFormat';

export type WorkstationsTimelineProps = TransferTimelineTabsProps;

const TIMELINE_ITEMS = [
  { value: 'design', label: 'Design timeline' },
  { value: 'production', label: 'Production timeline' },
] as const;

type TimelineRow = {
  id?: string;
  workstationName: string;
  timeline: string;
  assignedTo: string;
};

/** Fallback when store has no category for this station. */
const DESIGN_NAME_RE =
  /design|cad|prepress|artwork|mockup|creative|proof|technical|drawing|concept/i;

const DESIGN_SAMPLE: TimelineRow[] = [
  {
    workstationName: 'Design Workstation',
    timeline: '08 Jan 2026 – 22 Jan 2026',
    assignedTo: 'Alex Morgan, Jordan Lee',
  },
  {
    workstationName: 'CAD / Technical drawing',
    timeline: '15 Jan 2026 – 28 Jan 2026',
    assignedTo: 'Sam Okonkwo',
  },
  {
    workstationName: 'Prepress',
    timeline: '24 Jan 2026 – 05 Feb 2026',
    assignedTo: 'Priya Sharma',
  },
  {
    workstationName: 'Artwork approval',
    timeline: '01 Feb 2026 – 07 Feb 2026',
    assignedTo: 'Client review · Marvellous Adesanya',
  },
];

const PRODUCTION_SAMPLE: TimelineRow[] = [
  {
    workstationName: 'Printing Workstation',
    timeline: '10 Feb 2026 – 28 Feb 2026',
    assignedTo: 'Marvellous Adesanya',
  },
  {
    workstationName: 'Die cutting',
    timeline: '01 Mar 2026 – 08 Mar 2026',
    assignedTo: 'Chris Adebayo',
  },
  {
    workstationName: 'Assembly',
    timeline: '05 Mar 2026 – 20 Mar 2026',
    assignedTo: 'Elena Vasquez, Tom Reid',
  },
  {
    workstationName: 'Quality control',
    timeline: '18 Mar 2026 – 25 Mar 2026',
    assignedTo: 'QC lead · Nia Williams',
  },
  {
    workstationName: 'Packing & shipping',
    timeline: '22 Mar 2026 – 29 Mar 2026',
    assignedTo: 'Warehouse team',
  },
];

function isDesignWorkstation(
  ws: Workstation,
  storeWorkstations: readonly WorkstationCategoryMeta[]
): boolean {
  const meta = storeWorkstations.find((w) => w.id === ws.id);
  if (meta?.category?.toLowerCase().includes('design')) return true;
  return DESIGN_NAME_RE.test(ws.name);
}

function workstationToRow(ws: Workstation): TimelineRow {
  const start = ws.startDate ? formatDateOnly(ws.startDate) : null;
  const end = ws.dueDate ? formatDateOnly(ws.dueDate) : null;
  let timeline = '—';
  if (start && end) timeline = `${start} – ${end}`;
  else if (start) timeline = `From ${start}`;
  else if (end) timeline = `Due ${end}`;

  const assigned =
    ws.assignedTo && ws.assignedTo.length > 0
      ? ws.assignedTo.join(', ')
      : (ws.teamLeadName ?? 'Unassigned');

  return {
    id: ws.id,
    workstationName: ws.name || 'Workstation',
    timeline,
    assignedTo: assigned,
  };
}

function rowsFromProject(
  project: Project,
  kind: 'design' | 'production',
  storeWorkstations: readonly WorkstationCategoryMeta[]
): TimelineRow[] {
  const list = project.workstations ?? [];
  if (list.length === 0) {
    return kind === 'design' ? DESIGN_SAMPLE : PRODUCTION_SAMPLE;
  }

  const filtered = list.filter((ws) => {
    const design = isDesignWorkstation(ws, storeWorkstations);
    return kind === 'design' ? design : !design;
  });
  if (filtered.length === 0) return [];
  return filtered.map(workstationToRow);
}

function WorkstationCardGrid({ rows }: { rows: TimelineRow[] }) {
  return (
    <Box
      display="grid"
      w="100%"
      minW={0}
      gridTemplateColumns={{
        base: '1fr',
        sm: 'repeat(2, minmax(0, 1fr))',
        md: 'repeat(3, minmax(0, 1fr))',
        lg: 'repeat(4, minmax(0, 1fr))',
      }}
      gap={{ base: 3, md: 4 }}
    >
      {rows.map((workstation, index) => (
        <Box key={workstation.id ?? `${workstation.workstationName}-${index}`} minW={0}>
          <TimelineBox
            workstationName={workstation.workstationName}
            timeline={workstation.timeline}
            assignedTo={workstation.assignedTo}
          />
        </Box>
      ))}
    </Box>
  );
}

export function WorkstationsTimeline({
  projectId,
  project,
}: WorkstationsTimelineProps) {
  void projectId;

  const workstationsFromStore = useWorkstationStore((s) => s.workstations);

  const [activeTab, setActiveTab] = useState<string>(TIMELINE_ITEMS[0].value);

  const designRows = useMemo(
    () => rowsFromProject(project, 'design', workstationsFromStore),
    [project, workstationsFromStore]
  );
  const productionRows = useMemo(
    () => rowsFromProject(project, 'production', workstationsFromStore),
    [project, workstationsFromStore]
  );

  const gridRows = activeTab === 'design' ? designRows : productionRows;
  const hasProjectStations = (project.workstations ?? []).length > 0;
  const showEmpty = hasProjectStations && gridRows.length === 0;

  const tabStripWidth = useBreakpointValue<'full' | 'half'>({
    base: 'full',
    md: 'half',
  });

  return (
    <TabShell>
      <GroupTab
        width={tabStripWidth ?? 'full'}
        items={[...TIMELINE_ITEMS]}
        value={activeTab}
        onValueChange={setActiveTab}
      >
        <Box pt={{ base: 3, md: 4 }} w="100%" minW={0}>
          {activeTab === 'design' &&
            project.designWorkflowMode === 'INDEPENDENT' && (
              <Text fontSize="13px" color="#4A5565" mb={3} maxW="100%">
                Independent design workflow: design stations work in parallel;
                all must complete before production can start.
              </Text>
            )}
          {showEmpty ? (
            <Text color="#4A5565" fontSize="14px" py={6}>
              {activeTab === 'design'
                ? 'No design workstations are assigned to this project yet.'
                : 'No production workstations are assigned to this project yet.'}
            </Text>
          ) : (
            <WorkstationCardGrid rows={gridRows} />
          )}
        </Box>
      </GroupTab>
    </TabShell>
  );
}
