import { useEffect, useState } from "react";
import { fetchProjectById } from "../../api/projects";
import {
  mapApiProjectToProject,
  useProjectStore,
} from "../../store/projectStore";
import { useAuthStore } from "../../store/authStore";
import { useRecentItemsStore } from "../../store/recentItemsStore";
import type { Project } from "../../store/projectStore";

export function useProjectOverview(projectId: string | undefined) {
  const token = useAuthStore((s) => s.token);
  const currentUser = useAuthStore((s) => s.currentUserProfile);
  const { getProjectById } = useProjectStore();
  const addRecentProject = useRecentItemsStore((s) => s.addRecentProject);

  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(!!projectId);
  const [error, setError] = useState<string | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [workstationSectionTab, setWorkstationSectionTab] =
    useState("workstations");

  const isAdmin = currentUser?.role === "ADMIN";
  const displayProject =
    project ?? (projectId ? getProjectById(projectId) : null);

  useEffect(() => {
    if (!projectId || !token) {
      if (!projectId) {
        setProject(null);
        setIsLoading(false);
      }
      return;
    }
    const cached = getProjectById(projectId);
    if (cached) {
      setProject(cached);
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    fetchProjectById(projectId, token)
      .then((res) => {
        if (cancelled) return;
        if (res.project) {
          setProject(mapApiProjectToProject(res.project));
        } else {
          setProject(null);
        }
      })
      .catch((err) => {
        if (!cancelled)
          setError(
            err instanceof Error ? err.message : "Failed to load project",
          );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, token, getProjectById]);

  useEffect(() => {
    if (displayProject?.id && displayProject?.name) {
      addRecentProject(displayProject.id, displayProject.name);
    }
  }, [displayProject?.id, displayProject?.name, addRecentProject]);

  const refreshProject = async () => {
    if (!projectId || !token) return;
    const res = await fetchProjectById(projectId, token);
    if (res.project) setProject(mapApiProjectToProject(res.project));
  };

  const openEdit = () => {
    if (!displayProject) return;
    setIsEditOpen(true);
  };

  return {
    displayProject,
    isLoading,
    error,
    isAdmin,
    isEditOpen,
    setIsEditOpen,
    workstationSectionTab,
    setWorkstationSectionTab,
    openEdit,
    refreshProject,
  };
}
