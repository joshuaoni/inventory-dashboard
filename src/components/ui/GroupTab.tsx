import { useState, useEffect, useMemo, type ReactNode } from "react";
import { Box, Flex, Image, Text, Spinner } from "@chakra-ui/react";
import { Meta4ERPTabs, type Meta4ERPTabItem } from "./Meta4ERPTabs";
import {
  fetchTransfersByProject,
  type TransferApiResponse,
} from "../../api/transfers";
import { formatDateWithTime } from "../../utils/dateFormat";
import type { Project } from "../../store/projectStore";
import { useAuthStore } from "../../store/authStore";
import projectStageCompletedIcon from "../../assets/icons/project-stage-completed.svg";
import scopeIcon from "../../assets/icons/scope.svg";

export interface TimelineItem {
  title: string;
  time: string;
  note: string;
  stationNames: string[];
  createdAt: string;
}

function getStationName(
  ref: string | { _id: string; name?: string } | undefined,
): string {
  if (!ref) return "";
  if (typeof ref === "string") return "";
  return ref.name ?? "";
}

function getCreatedByName(
  ref:
    | string
    | { _id: string; firstName?: string; lastName?: string }
    | undefined,
): string {
  if (!ref) return "";
  if (typeof ref === "string") return "";
  return `${ref.firstName ?? ""} ${ref.lastName ?? ""}`.trim();
}

function buildOverviewTimeline(
  project: Project,
  transfers: TransferApiResponse[],
): TimelineItem[] {
  const items: TimelineItem[] = [];
  const firstStationName =
    project.workstations?.[0]?.name ?? "Starting station";

  const projectCreatedAt =
    project.rawCreatedAt ?? project.dateStarted ?? project.createdDate ?? "";
  if (projectCreatedAt) {
    const createdBy = project.createdBy ?? "";
    const title = createdBy
      ? `Project created by ${createdBy}`
      : "Project created";
    items.push({
      title,
      time: formatDateWithTime(projectCreatedAt),
      note: `Project started with ${project.quantity ?? 0} units at ${firstStationName}.`,
      stationNames: [firstStationName],
      createdAt: projectCreatedAt,
    });
  }

  const sortedTransfers = [...transfers].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  for (const t of sortedTransfers) {
    const toName = getStationName(t.toStation);
    const fromName = getStationName(t.fromStation);
    const stationNames = [fromName, toName].filter(Boolean);
    const createdByName = getCreatedByName(t.createdBy);
    const title = createdByName
      ? `Transfer order for ${t.quantity} units to ${toName} by ${createdByName}`
      : `Transfer order for ${t.quantity} units to ${toName}`;

    const noteParts: string[] = [];
    if (t.reason?.trim()) {
      noteParts.push(`Note: ${t.reason.trim()}.`);
    }
    noteParts.push(`Status: ${t.status}.`);
    if (t.status === "RECEIVED" && t.receivedAt) {
      noteParts.push(`Received at ${formatDateWithTime(t.receivedAt)}.`);
    }
    const note = noteParts.join(" ");

    items.push({
      title,
      time: formatDateWithTime(t.createdAt),
      note,
      stationNames,
      createdAt: t.createdAt,
    });
  }

  return items.sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

function getUniqueStationNames(
  project: Project,
  transfers: TransferApiResponse[],
): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();
  for (const ws of project.workstations ?? []) {
    if (ws.name && !seen.has(ws.name)) {
      seen.add(ws.name);
      ordered.push(ws.name);
    }
  }
  const sortedTransfers = [...transfers].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  for (const t of sortedTransfers) {
    const toName = getStationName(t.toStation);
    const fromName = getStationName(t.fromStation);
    for (const name of [fromName, toName]) {
      if (name && !seen.has(name)) {
        seen.add(name);
        ordered.push(name);
      }
    }
  }
  return ordered;
}

export interface GroupTabProps {
  items: Meta4ERPTabItem[];
  value: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
  /** `full` (default) stretches the tab row; `half` keeps the tab row only as wide as the labels. Panel stays full width. */
  width?: "full" | "half";
}

export function GroupTab({
  items,
  value,
  onValueChange,
  children,
  width = "full",
}: GroupTabProps) {
  return (
    <Meta4ERPTabs
      variant="underline"
      items={items}
      value={value}
      onValueChange={onValueChange}
      scrollClassName="hide-horizontal-scrollbar"
      width={width}>
      {children}
    </Meta4ERPTabs>
  );
}

export interface TransferTimelineTabsProps {
  projectId: string;
  project: Project;
}

const renderTimeline = (timelineData: TimelineItem[]) => {
  if (timelineData.length === 0) {
    return (
      <Text color="#4A5565" fontSize="14px">
        No timeline events for this view.
      </Text>
    );
  }
  return (
    <>
      {timelineData.map((item, index) => (
        <Box key={`${item.title}-${item.time}-${index}`}>
          <Flex alignItems="start" gap={4}>
            <Box
              position="relative"
              display="flex"
              flexDirection="column"
              alignItems="center">
              <Image src={projectStageCompletedIcon} alt="project stage" />
              {index < timelineData.length - 1 && (
                <Box
                  w="2px"
                  h="80px"
                  borderLeft="2px"
                  borderStyle="dashed"
                  borderColor="#D1D5DC"
                  mt={2}
                  mb={2}
                />
              )}
            </Box>
            <Box flex={1} pb={index < timelineData.length - 1 ? 10 : 0}>
              <Text fontWeight={500} mb={1}>
                {item.title}
              </Text>
              <Text color="#4A5565" fontSize="14px" mb={1}>
                {item.time}
              </Text>
              <Text color="#4A5565" fontSize="14px">
                {item.note}
              </Text>
            </Box>
          </Flex>
        </Box>
      ))}
    </>
  );
};

export function TransferTimelineTabs({
  projectId,
  project,
}: TransferTimelineTabsProps) {
  const token = useAuthStore((s) => s.token);
  const [activeTab, setActiveTab] = useState("Overview");
  const [transfers, setTransfers] = useState<TransferApiResponse[]>([]);
  const [isLoadingTransfers, setIsLoadingTransfers] = useState(true);
  const [transfersError, setTransfersError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId || !token) {
      setIsLoadingTransfers(false);
      return;
    }
    let cancelled = false;
    setIsLoadingTransfers(true);
    setTransfersError(null);
    fetchTransfersByProject(projectId, token)
      .then((res) => {
        if (!cancelled) {
          setTransfers(res.transfers ?? []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setTransfersError(
            err instanceof Error ? err.message : "Failed to load transfers",
          );
          setTransfers([]);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingTransfers(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, token]);

  const overviewTimeline = useMemo(
    () => buildOverviewTimeline(project, transfers),
    [project, transfers],
  );

  const stationNames = useMemo(
    () => getUniqueStationNames(project, transfers),
    [project, transfers],
  );

  const tabs = useMemo(() => ["Overview", ...stationNames], [stationNames]);

  const tabItems = useMemo(
    () =>
      tabs.map((t) => ({
        value: t,
        label: t,
        icon:
          t === "Overview" ? (
            <Image src={scopeIcon} alt="" boxSize="16px" display="inline" />
          ) : undefined,
      })),
    [tabs],
  );

  const effectiveTab = tabs.includes(activeTab) ? activeTab : "Overview";

  const timelineByTab = useMemo(() => {
    const map: Record<string, TimelineItem[]> = {
      Overview: overviewTimeline,
    };
    for (const name of stationNames) {
      map[name] = overviewTimeline.filter((item) =>
        item.stationNames.some((s) => s === name),
      );
    }
    return map;
  }, [overviewTimeline, stationNames]);

  const renderTabContent = () => {
    if (isLoadingTransfers) {
      return (
        <Flex py={8} justify="center">
          <Spinner size="lg" color="#1447E6" />
        </Flex>
      );
    }
    if (transfersError) {
      return (
        <Text color="red.500" py={4}>
          {transfersError}
        </Text>
      );
    }
    const data = timelineByTab[effectiveTab] ?? [];
    return renderTimeline(data);
  };

  return (
    <GroupTab items={tabItems} value={effectiveTab} onValueChange={setActiveTab}>
      {renderTabContent()}
    </GroupTab>
  );
}
