import { useEffect, useMemo, useState } from "react";
import { useMediaQuery } from "@chakra-ui/react";
import { useProjectStore } from "../../../store";
import { useAuthStore } from "../../../store/authStore";
import { useWorkstationStore } from "../../../store/workstationStore";

export function useProjectsTab() {
  const { projects, fetchProjects, isLoadingProjects, projectsError } =
    useProjectStore();
  const { workstations, fetchWorkstations } = useWorkstationStore();
  const { token, currentUserProfile } = useAuthStore();
  const [search, setSearch] = useState("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [tableResetKey, setTableResetKey] = useState(0);
  const [pageItemCount, setPageItemCount] = useState(15);
  const [isMobile] = useMediaQuery(["(max-width: 768px)"]);

  const designStationIds = useMemo(
    () =>
      new Set(
        workstations
          .filter((ws) => ws.category?.toLowerCase().includes("design"))
          .map((ws) => ws.id),
      ),
    [workstations],
  );

  const isDesignStaff = Boolean(
    currentUserProfile?.role === "STAFF" &&
      currentUserProfile?.stations?.some((s) => designStationIds.has(s.id)),
  );

  const assignedProjectIds = useMemo(
    () =>
      isDesignStaff && currentUserProfile?.assignedProjects?.length
        ? new Set(currentUserProfile.assignedProjects.map((p) => p.id))
        : null,
    [isDesignStaff, currentUserProfile],
  );

  useEffect(() => {
    fetchProjects(token || undefined);
  }, [fetchProjects, token]);

  useEffect(() => {
    if (token && workstations.length === 0) {
      fetchWorkstations(token);
    }
  }, [token, workstations.length, fetchWorkstations]);

  const normalizedSearch = search.trim().toLowerCase();

  return {
    projects,
    isLoadingProjects,
    projectsError,
    designStationIds,
    assignedProjectIds,
    normalizedSearch,
    search,
    setSearch,
    selectedProjectIds,
    setSelectedProjectIds,
    tableResetKey,
    clearSelection: () => { setSelectedProjectIds([]); setTableResetKey((k) => k + 1); },
    pageItemCount,
    setPageItemCount,
    isMobile,
  };
}
