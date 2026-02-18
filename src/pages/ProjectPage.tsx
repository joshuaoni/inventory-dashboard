import { useParams } from 'react-router-dom';
import { Box } from '@chakra-ui/react';
import { ProjectOverview } from '../components/ProjectOverview';

export const ProjectPage = () => {
  const { projectId } = useParams<{ projectId: string }>();

  // Debug: inspect the projectId coming from the route
  console.log(
    '[ProjectPage] route param projectId:',
    projectId,
    'type:',
    typeof projectId
  );
  console.log('[ProjectPage] current path:', window.location.pathname);

  return (
    <Box>
      <ProjectOverview projectId={projectId} />
    </Box>
  );
};
