import { useState } from "react";
import { Box, Text } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Meta4ERPTable,
  type TableAction,
} from "../../ui/Meta4ERPTable";
import type { Project } from "../../../store/projectStore";
import { useProjectStore } from "../../../store";
import { useAuthStore } from "../../../store/authStore";
import type { TransferApiResponse } from "../../../api/transfers";
import { resumeProject } from "../../../api/projects";
import { projectKeys } from "../../../queries/projects";
import actionsIcon from "../../../assets/icons/actions-icon.svg";
import { getColumns } from "./columns";
import { DeliverActionMenu, IncomingActionMenu, InProgressActionMenu } from "./ActionMenus";
import { PauseReasonModal } from "./PauseReasonModal";
import { ConfirmPauseProject } from "../../ProjectScreen/ConfirmPauseProject";
import { getRowStatus } from "./utils";

interface WorkstationProjectsTableProps {
  data: Project[];
  incomingTransfers?: TransferApiResponse[];
  outgoingTransfers?: TransferApiResponse[];
  activeTab?: string;
  workstationId?: string;
  projectBucketMap?: Map<string, string>;
  isDesignWorkstation?: boolean;
  onOpenSubmitDesign?: (projectId: string) => void;
  onRequestDeliver?: (project: Project) => void;
  onSelectionChange?: (ids: string[]) => void;
  isFulfillmentWorkstation?: boolean;
}

export const WorkstationProjectsTable = ({
  data,
  incomingTransfers = [],
  outgoingTransfers = [],
  activeTab = "All",
  workstationId,
  projectBucketMap,
  isDesignWorkstation = false,
  isFulfillmentWorkstation = false,
  onOpenSubmitDesign,
  onRequestDeliver,
  onSelectionChange,
}: WorkstationProjectsTableProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    openStartJobPopup,
    openTransferOrder,
    setProjectForTransfer,
    openSuccessPopup,
  } = useProjectStore();
  const { currentUserProfile, token } = useAuthStore();

  const isStaff = currentUserProfile?.role === "STAFF";
  const role = currentUserProfile?.role;
  const isAdminOrManager = role === "ADMIN" || role === "MANAGER";
  const isTeamLead =
    isStaff && (currentUserProfile?.leadingStations?.length ?? 0) > 0;
  const canPause = isAdminOrManager || isTeamLead;

  const [confirmPauseTarget, setConfirmPauseTarget] = useState<Project | null>(null);
  const [pauseTarget, setPauseTarget] = useState<Project | null>(null);

  const shouldShowStartJob =
    activeTab === "Incoming" ||
    (isDesignWorkstation && activeTab === "Incoming Designs");
  const shouldShowNotStartedActions =
    isDesignWorkstation && activeTab === "Not Started Designs";
  const shouldShowTransfer =
    activeTab === "In Progress" ||
    activeTab === "Paused" ||
    (isDesignWorkstation &&
      (activeTab === "In Progress" ||
        activeTab === "In Progress Designs" ||
        activeTab === "Rejected" ||
        activeTab === "Rejected Designs"));

  const handleIncomingStartJob = (
    item: Project,
    triggerEl: HTMLElement | null,
  ) => {
    const syntheticEvent = triggerEl
      ? ({ currentTarget: triggerEl } as unknown as React.MouseEvent)
      : undefined;
    if (syntheticEvent) {
      openStartJobPopup(
        item,
        syntheticEvent,
        "Incoming",
        incomingTransfers,
        workstationId,
        isDesignWorkstation && item.status === "Not Started"
            ? "design-project"
            : isDesignWorkstation
            ? "design-receive"
            : "station",
      );
    }
  };

  const handleTransferOrBlock = (item: Project) => {
    if (item.status === "On Hold") {
      openSuccessPopup("Project currently paused", "Resume the project first to transfer.");
      return;
    }
    setProjectForTransfer(item);
    openTransferOrder();
  };

  const handleResume = async (p: Project) => {
    try {
      await resumeProject(p.id, token ?? undefined);
      openSuccessPopup("Project resumed successfully.");
      queryClient.invalidateQueries({ queryKey: projectKeys.byStationRoot() });
      queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    } catch (err: unknown) {
      openSuccessPopup(
        "Error",
        err instanceof Error ? err.message : "Failed to resume project",
      );
    }
  };

  const actions: TableAction<Project>[] = [];

  if (shouldShowNotStartedActions) {
    actions.push({
      tooltip: "Actions",
      render: (item) =>
        isAdminOrManager ? (
          <IncomingActionMenu
            project={item}
            onStartJob={handleIncomingStartJob}
            onPause={(p) => setConfirmPauseTarget(p)}
            canPause={false}
            isDirectPause={isAdminOrManager}
            isDesignWorkstation={isDesignWorkstation}
          />
        ) : (
          <Box
            px={3} py={1} borderRadius="6px"
            bg="#F1F5F9" border="1px solid #CBD5E1"
            fontSize="12px" color="#64748B" fontWeight={500}
            whiteSpace="nowrap"
          >
            Not Started
          </Box>
        ),
    });
  }

  if (shouldShowStartJob) {
    actions.push({
      tooltip: "Actions",
      render: (item) => (
        <IncomingActionMenu
          project={item}
          onStartJob={handleIncomingStartJob}
          onPause={(p) => setConfirmPauseTarget(p)}
          canPause={false}
          isDirectPause={isAdminOrManager}
          isDesignWorkstation={isDesignWorkstation}
        />
      ),
    });
  }

  if (shouldShowTransfer) {
    actions.push({
      render: (item) => (
        <InProgressActionMenu
          project={item}
          canPause={canPause}
          canResume={isAdminOrManager && item.status === "On Hold"}
          isDirectPause={isAdminOrManager}
          onTransfer={() => handleTransferOrBlock(item)}
          onPause={(p) => setConfirmPauseTarget(p)}
          onResume={handleResume}
          onSubmitDesign={isDesignWorkstation ? onOpenSubmitDesign : undefined}
          showTransfer={!isDesignWorkstation}
        />
      ),
      tooltip: "Actions",
    });
  }

  if (
    (activeTab === "Completed" || activeTab === "Pending Delivery") &&
    isAdminOrManager &&
    onRequestDeliver
  ) {
    actions.push({
      tooltip: "Deliver",
      render: (item) => {
        const bucket = projectBucketMap?.get(item.id);
        if (activeTab === "Pending Delivery" && bucket !== "Completed")
          return <Text color="#4A5565" fontSize="13px">—</Text>;
        return <DeliverActionMenu project={item} onDeliver={onRequestDeliver} />;
      },
    });
  }

  if (activeTab === "All") {
    actions.push({
      render: (item) => {
        const status = getRowStatus(item, activeTab, workstationId, projectBucketMap, incomingTransfers, outgoingTransfers, isDesignWorkstation);
        if (status === "Incoming" || (isDesignWorkstation && status === "Not Started" && isAdminOrManager)) {
          return (
            <IncomingActionMenu
              project={item}
              onStartJob={handleIncomingStartJob}
              onPause={(p) => setConfirmPauseTarget(p)}
              canPause={false}
              isDirectPause={isAdminOrManager}
              isDesignWorkstation={isDesignWorkstation}
            />
          );
        }
        const isInProgressLike =
          status === "In Progress" ||
          (isDesignWorkstation && status === "Rejected");
        if (isInProgressLike && (canPause || isDesignWorkstation)) {
          return (
            <InProgressActionMenu
              project={item}
              canPause={canPause}
              canResume={isAdminOrManager && item.status === "On Hold"}
              isDirectPause={isAdminOrManager}
              onTransfer={() => handleTransferOrBlock(item)}
              onPause={(p) => setConfirmPauseTarget(p)}
              onResume={handleResume}
              onSubmitDesign={isDesignWorkstation ? onOpenSubmitDesign : undefined}
              showTransfer={!isDesignWorkstation}
            />
          );
        }
        return (
          <Box
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              if (isInProgressLike) handleTransferOrBlock(item);
            }}>
            <img
              src={actionsIcon}
              alt=""
              width={20}
              height={20}
              style={{ display: "block", cursor: "pointer" }}
            />
          </Box>
        );
      },
      tooltip: "Actions",
    });
  }

  return (
    <Box>
      <Meta4ERPTable
        data={data}
        columns={getColumns(
          isStaff,
          activeTab,
          outgoingTransfers,
          workstationId,
          incomingTransfers,
          isDesignWorkstation,
          isDesignWorkstation,
          projectBucketMap,
          isFulfillmentWorkstation,
        )}
        showCheckboxes={!isStaff}
        onSelectionChange={(ids) => onSelectionChange?.(ids)}
        actions={actions}
        pageSize={10}
        onRowClick={(item) => navigate(`/projects/${item.id}`)}
      />

      {confirmPauseTarget && (
        <ConfirmPauseProject
          onCancel={() => setConfirmPauseTarget(null)}
          onConfirm={() => {
            setPauseTarget(confirmPauseTarget);
            setConfirmPauseTarget(null);
          }}
        />
      )}

      {pauseTarget && workstationId && (
        <PauseReasonModal
          project={pauseTarget}
          workstationId={workstationId}
          isDirectPause={isAdminOrManager}
          onClose={() => setPauseTarget(null)}
          onSuccess={() => {
            openSuccessPopup(
              "Paused successfully",
              "Your request is pending admin review",
            );
            queryClient.invalidateQueries({ queryKey: projectKeys.byStationRoot() });
            queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
          }}
        />
      )}
    </Box>
  );
};
