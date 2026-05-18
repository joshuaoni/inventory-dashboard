import type { Project } from "../../../store/projectStore";
import type { TransferApiResponse } from "../../../api/transfers";

export const getRowStatus = (
  project: Project,
  activeTab: string,
  workstationId: string | undefined,
  projectBucketMap: Map<string, string> | undefined,
  incomingTransfers: TransferApiResponse[],
  outgoingTransfers: TransferApiResponse[],
  isDesignWorkstation: boolean,
): string => {
  if (!workstationId) {
    if (activeTab === "Transferred" || (isDesignWorkstation && activeTab === "In Review"))
      return activeTab;
    return activeTab || "";
  }
  if (activeTab && activeTab !== "All") return activeTab;

  if (projectBucketMap) return projectBucketMap.get(project.id) ?? "";

  const projectId = project.id;
  const quantityAtStation = project.quantity ?? 0;

  const getStId = (s: any): string | undefined => {
    if (!s) return undefined;
    if (typeof s === "string") return s;
    return s._id ?? s.id;
  };

  const isRealOutgoing = (t: TransferApiResponse): boolean => {
    const fromId = getStId(t.fromStation);
    const toId = getStId(t.toStation);
    if (!fromId && toId) return true;
    return !!fromId && !!toId && fromId !== toId;
  };

  const matchesProject = (t: TransferApiResponse): boolean => {
    const tAny = t as any;
    if (tAny.projectId) return tAny.projectId === projectId;
    if (!t.project) return false;
    const pid = typeof t.project === "string" ? t.project : (t.project as any)._id;
    return pid === projectId;
  };

  const hasIncomingPending =
    incomingTransfers.some(
      (t) =>
        matchesProject(t) &&
        (t.status === "PENDING" || t.status === "IN_TRANSIT" || t.status === "PAUSED"),
    );

  const hasReceived = incomingTransfers.some(
    (t) => matchesProject(t) && (t.status === "RECEIVED" || t.status === "COMPLETED"),
  );

  const hasRealOutgoing = outgoingTransfers.some((t) => isRealOutgoing(t) && matchesProject(t));

  if (hasIncomingPending) return "Incoming";
  if (!hasReceived && quantityAtStation > 0 && !hasRealOutgoing) return "Incoming";
  if (quantityAtStation > 0) return "In Progress";

  const isAssignedToThisStation =
    project.workstations?.some((ws) => String(ws.id) === String(workstationId)) ?? false;
  if (isAssignedToThisStation && quantityAtStation === 0 && !hasIncomingPending && !hasRealOutgoing && !hasReceived) {
    return "In Progress";
  }

  if (hasRealOutgoing || hasReceived) return "Transferred";
  return "";
};
