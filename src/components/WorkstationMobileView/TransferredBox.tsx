import type { Project } from '../../store/projectStore';
import { ProjectCard } from './ProjectCard';

interface TransferredBoxProps {
  project: Project;
}

export const TransferredBox = ({ project }: TransferredBoxProps) => (
  <ProjectCard project={project} statusLabel="Transferred" />
);
