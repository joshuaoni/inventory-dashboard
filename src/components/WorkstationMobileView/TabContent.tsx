import { Box, Text } from '@chakra-ui/react';
import { IncomingBox } from './IncomingBox';
import { InProgressBox } from './InProgressBox';
import { TransferredBox } from './TransferredBox';
import { ProjectCard } from './ProjectCard';
import { getDesignStatusAtStation } from '../../utils/designWorkstationStatus';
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
  onOpenSubmitDesign?: (projectId: string) => void;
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
  onOpenSubmitDesign,
}: TabContentProps) {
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
    if (designListForActiveTab.length === 0) {
      return <Empty message="No projects for this tab." />;
    }

    if (activeTab === 'All') {
      return (
        <>
          {designListForActiveTab.map((p) => {
            const s = getDesignStatusAtStation(p, workstationId);
            const key = `${p.id}-${s}`;
            if (s === 'INCOMING' || s === 'NOT_SUBMITTED') {
              return (
                <IncomingBox
                  key={key}
                  project={p}
                  workstationId={workstationId}
                  incomingTransfers={incomingTransfers}
                />
              );
            }
            if (s === 'IN_PROGRESS') {
              return <InProgressBox key={key} project={p} workstationId={workstationId} />;
            }
            if (s === 'IN_REVIEW') return <ProjectCard key={key} project={p} statusLabel="In Review" />;
            if (s === 'ACCEPTED') return <ProjectCard key={key} project={p} statusLabel="Approved" />;
            if (s === 'REJECTED') {
              return (
                <ProjectCard
                  key={key}
                  project={p}
                  statusLabel="Rejected"
                  menuItems={
                    onOpenSubmitDesign
                      ? [{ label: 'Submit Design', onClick: () => onOpenSubmitDesign(p.id) }]
                      : []
                  }
                />
              );
            }
            return null;
          })}
        </>
      );
    }

    if (activeTab === 'Incoming' || activeTab === 'Not Submitted') {
      return (
        <>
          {designListForActiveTab.map((p) => (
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
      return (
        <>
          {designListForActiveTab.map((p) => (
            <InProgressBox key={p.id} project={p} workstationId={workstationId} />
          ))}
        </>
      );
    }
    if (activeTab === 'In Review') {
      return (
        <>
          {designListForActiveTab.map((p) => (
            <ProjectCard key={p.id} project={p} statusLabel="In Review" />
          ))}
        </>
      );
    }
    if (activeTab === 'Approved') {
      return (
        <>
          {designListForActiveTab.map((p) => (
            <ProjectCard key={p.id} project={p} statusLabel="Approved" />
          ))}
        </>
      );
    }
    if (activeTab === 'Rejected') {
      return (
        <>
          {designListForActiveTab.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              statusLabel="Rejected"
              menuItems={
                onOpenSubmitDesign
                  ? [{ label: 'Submit Design', onClick: () => onOpenSubmitDesign(p.id) }]
                  : []
              }
            />
          ))}
        </>
      );
    }
    return null;
  }

  if (fulfillmentStation) {
    if (activeTab === 'Pending Delivery') {
      const pipeline = [
        ...filteredIncoming.map((p) => ({ p, label: 'Incoming' })),
        ...filteredInProgress.map((p) => ({ p, label: 'In Progress' })),
        ...filteredPaused.map((p) => ({ p, label: 'Paused' })),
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
