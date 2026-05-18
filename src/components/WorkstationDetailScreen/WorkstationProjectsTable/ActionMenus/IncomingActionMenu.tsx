import { PlayCircle, PauseCircle } from "lucide-react";
import { TableActionMenu } from "../../../ui/TableActionMenu";
import type { Project } from "../../../../store/projectStore";

export const IncomingActionMenu = ({
  project,
  onStartJob,
  onPause,
  canPause,
  isDirectPause,
  isDesignWorkstation = false,
}: {
  project: Project;
  onStartJob: (project: Project, triggerEl: HTMLElement | null) => void;
  onPause: (project: Project) => void;
  canPause: boolean;
  isDirectPause: boolean;
  isDesignWorkstation?: boolean;
}) => {
  const items = [
    {
      icon: <PlayCircle size={16} />,
      label: isDesignWorkstation ? "Start Design" : "Start Job",
      iconColor: "#4A5565",
      onClick: (e: React.MouseEvent) => {
        e.stopPropagation();
        onStartJob(project, e.currentTarget as HTMLElement);
      },
    },
    ...(canPause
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

  return <TableActionMenu items={items} />;
};
