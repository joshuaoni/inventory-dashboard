import { useProjectStore } from '../../store';
import { CreateProjectPopup } from './CreateProjectPopup';

export const NewProjectPopup = () => {
  const { closeNewProject } = useProjectStore();
  return <CreateProjectPopup onClose={closeNewProject} />;
};
