import { Box, Text } from '@chakra-ui/react';
import { Meta4Loader } from '../ui/Meta4Loader';
import { IncomingBox } from './IncomingBox';
import { InProgressBox } from './InProgressBox';
import { TransferredBox } from './TransferredBox';
import { ProjectCard } from './ProjectCard';
import { formatDesignStatusLabel } from '../../utils/designWorkstationStatus';
import type { Project } from '../../store/projectStore';
import type { TransferApiResponse } from '../../api/transfers';

interface TabContentProps {
  activeTab: string;
  workstationId?: string;
  incomingTransfers?: TransferApiResponse[];
  // standard lists (unfiltered for empty state, filtered for render)
  incomingProjects: Project[];
  filteredIncoming: Project[];
  inProgressProjects: Project[];
  filteredInProgress: Project[];
  pausedProjects: Project[];
  filteredPaused: Project[];
  transferredProjects: Project[];
  filteredTransferred: Project[];
  // fulfillment
  fulfillmentStation: boolean;
  filteredFulfillmentCompleted: Project[];
  fulfillmentDeliveredProjects: Project[];
  filteredFulfillmentDelivered: Project[];
  fulfillmentCanDeliverCompleted: boolean;
  onDeliverCompletedProject?: (project: Project) => void;
  // omole
  omoleFinishedStore: boolean;
  // design
  designWorkstation: boolean;
  designProjectsPool?: Project[];
  designListForActiveTab: Project[];
  designRawStatusMap?: Map<string, string>;
  onOpenSubmitDesign?: (projectId: string) => void;
  isLoadingDashboard?: boolean;
}

function Empty({ message }: { message: string }) {
  return (
    <Box py={8}>
      <Text color="#4A5565" textAlign="center" fontSize="14px">
        {message}
      </Text>
    </Box>
  );
}

export function TabContent({
  activeTab,
  workstationId,
  incomingTransfers,
  incomingProjects,
  filteredIncoming,
  inProgressProjects,
  filteredInProgress,
  pausedProjects,
  filteredPaused,
  transferredProjects,
  filteredTransferred,
  fulfillmentStation,
  filteredFulfillmentCompleted,
  fulfillmentDeliveredProjects,
  filteredFulfillmentDelivered,
  fulfillmentCanDeliverCompleted,
  onDeliverCompletedProject,
  omoleFinishedStore,
  designWorkstation,
  designProjectsPool,
  designListForActiveTab,
  designRawStatusMap,
  onOpenSubmitDesign,
  isLoadingDashboard = false,
}: TabContentProps) {
  if (isLoadingDashboard) {
    return (
      <Box py={10} display="flex" justifyContent="center">
        <Meta4Loader size={60} />
      </Box>
    );
  }

  if (omoleFinishedStore) {
    return (
      <>
        {filteredTransferred.map((p) => (
          <InProgressBox key={p.id} project={p} workstationId={workstationId} />
        ))}
      </>
    );
  }

  if (designWorkstation && workstationId && designProjectsPool !== undefined) {
    if (isLoadingDashboard) {
      return (
        <Box py={8} display="flex" justifyContent="center">
          <Meta4Loader size={40} />
        </Box>
      );
    }
    if (designListForActiveTab.length === 0) {
      return <Empty message="No projects for this tab." />;
    }

    return (
      <>
        {designListForActiveTab.map((p) => {
          const rawStatus = designRawStatusMap?.get(p.id) ?? '';
          const resolvedLabel = formatDesignStatusLabel(rawStatus);
          const key = `${p.id}-${resolvedLabel}`;
          if (resolvedLabel === 'Incoming') {
            return (
              <IncomingBox
                key={key}
                project={p}
                workstationId={workstationId}
                incomingTransfers={incomingTransfers}
                statusLabel={resolvedLabel}
              />
            );
          }
          if (resolvedLabel === 'In Progress' || resolvedLabel === 'Rejected') {
            return (
              <ProjectCard
                key={key}
                project={p}
                statusLabel={resolvedLabel}
                menuItems={
                  onOpenSubmitDesign
                    ? [{ label: 'Submit Design', onClick: () => onOpenSubmitDesign(p.id) }]
                    : []
                }
              />
            );
          }
          return (
            <ProjectCard key={key} project={p} statusLabel={resolvedLabel} />
          );
        })}
      </>
    );
  }

  if (fulfillmentStation) {
    if (activeTab === 'Pending Delivery') {
      const pipeline = [
        ...filteredIncoming.map((p) => ({ p, label: 'Incoming' })),
        ...filteredInProgress.map((p) => ({ p, label: 'In Progress' })),
        ...filteredPaused.map((p) => ({ p, label: 'On Hold' })),
        ...filteredTransferred.map((p) => ({ p, label: 'Transferred' })),
        ...filteredFulfillmentCompleted.map((p) => ({ p, label: 'Completed' })),
      ];
      if (pipeline.length === 0) return <Empty message="No projects pending delivery." />;
      return (
        <>
          {pipeline.map(({ p, label }) => (
            <ProjectCard
              key={`${p.id}-${label}`}
              project={p}
              statusLabel={label}
              menuItems={
                label === 'Completed' && fulfillmentCanDeliverCompleted
                  ? [{ label: 'Mark Delivered', onClick: () => onDeliverCompletedProject?.(p) }]
                  : []
              }
            />
          ))}
        </>
      );
    }
    if (filteredFulfillmentDelivered.length === 0) {
      return (
        <Empty
          message={
            fulfillmentDeliveredProjects.length === 0
              ? 'No delivered projects.'
              : 'No projects match your search.'
          }
        />
      );
    }
    return (
      <>
        {filteredFulfillmentDelivered.map((p) => (
          <ProjectCard key={p.id} project={p} statusLabel="Delivered" />
        ))}
      </>
    );
  }

  // Standard workstation tabs
  if (activeTab === 'Incoming') {
    if (filteredIncoming.length === 0) {
      return (
        <Empty
          message={
            incomingProjects.length === 0
              ? 'No incoming projects.'
              : 'No projects match your search.'
          }
        />
      );
    }
    return (
      <>
        {filteredIncoming.map((p) => (
          <IncomingBox
            key={p.id}
            project={p}
            workstationId={workstationId}
            incomingTransfers={incomingTransfers}
          />
        ))}
      </>
    );
  }

  if (activeTab === 'In Progress') {
    if (filteredInProgress.length === 0) {
      return (
        <Empty
          message={
            inProgressProjects.length === 0
              ? 'No projects in progress.'
              : 'No projects match your search.'
          }
        />
      );
    }
    return (
      <>
        {filteredInProgress.map((p) => (
          <InProgressBox key={p.id} project={p} workstationId={workstationId} />
        ))}
      </>
    );
  }

  if (activeTab === 'Paused') {
    if (filteredPaused.length === 0) {
      return (
        <Empty
          message={
            pausedProjects.length === 0
              ? 'No paused projects.'
              : 'No projects match your search.'
          }
        />
      );
    }
    return (
      <>
        {filteredPaused.map((p) => (
          <InProgressBox key={p.id} project={p} workstationId={workstationId} />
        ))}
      </>
    );
  }

  // Transferred
  if (filteredTransferred.length === 0) {
    return (
      <Empty
        message={
          transferredProjects.length === 0
            ? 'No transferred projects.'
            : 'No projects match your search.'
        }
      />
    );
  }
  return (
    <>
      {filteredTransferred.map((p) => (
        <TransferredBox key={p.id} project={p} />
      ))}
    </>
  );
}
