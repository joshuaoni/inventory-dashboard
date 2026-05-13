import { useParams } from 'react-router-dom';
import { ProjectOverview } from '../components/ProjectOverview';

export const ProjectPage = () => {
  const { projectId } = useParams<{ projectId: string }>();
  return <ProjectOverview projectId={projectId} />;
};
