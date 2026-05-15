import { ArrowRightCircle, PauseCircle, PlayCircle, CheckCircle } from "lucide-react";
import { TableActionMenu } from "../../../ui/TableActionMenu";
import type { Project } from "../../../../store/projectStore";

export const InProgressActionMenu = ({
  project,
  onTransfer,
  canPause,
  canResume,
  isDirectPause,
  onPause,
  onResume,
  onSubmitDesign,
  showTransfer = true,
}: {
  project: Project;
  onTransfer: () => void;
  canPause: boolean;
  canResume: boolean;
  isDirectPause: boolean;
  onPause: (project: Project) => void;
  onResume?: (project: Project) => void;
  onSubmitDesign?: (projectId: string) => void;
  showTransfer?: boolean;
}) => {
  const items = [
    ...(showTransfer
      ? [
          {
            icon: <ArrowRightCircle size={16} />,
            label: "Transfer",
            iconColor: "#4A5565",
            onClick: (e: React.MouseEvent) => {
              e.stopPropagation();
              onTransfer();
            },
          },
        ]
      : []),
    ...(onSubmitDesign
      ? [
          {
            icon: <CheckCircle size={16} />,
            label: "Submit Design",
            iconColor: "#4A5565",
            onClick: (e: React.MouseEvent) => {
              e.stopPropagation();
              onSubmitDesign(project.id);
            },
          },
        ]
      : []),
    ...(canResume
      ? [
          {
            icon: <PlayCircle size={16} />,
            label: "Resume Project",
            iconColor: "#2E7D32",
            onClick: (e: React.MouseEvent) => {
              e.stopPropagation();
              onResume?.(project);
            },
          },
        ]
      : canPause && project.status !== "On Hold"
        ? [
            {
              icon: <PauseCircle size={16} />,
              label: isDirectPause ? "Pause Project" : "Request Pause",
              iconColor: "#92400E",
              onClick: (e: React.MouseEvent) => {
                e.stopPropagation();
                onPause(project);
              },
            },
          ]
        : []),
  ];

  if (items.length === 0) return null;

  return <TableActionMenu items={items} />;
};
