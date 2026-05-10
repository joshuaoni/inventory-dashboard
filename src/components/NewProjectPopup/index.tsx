import { useProjectStore } from '../../store';
import { CreateProjectPopupSub } from './CreateProjectPopupSub';

export const NewProjectPopup = () => {
  const { isNewProjectOpen, closeNewProject } = useProjectStore();
  if (!isNewProjectOpen) return null;
  return <CreateProjectPopupSub onClose={closeNewProject} />;
};
