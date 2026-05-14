import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMediaQuery } from '@chakra-ui/react';
import { useWorkstationStore, toWorkstationData } from '../../store/workstationStore';
import { useProjectStore, useAuthStore } from '../../store';
import { useSidebarStore } from '../../store/sidebarStore';
import type { WorkstationData } from '../../store/workstationStore';

export type DesignWorkstationListItem = WorkstationData & { isDesign: true };
export type WorkstationListItem = WorkstationData | DesignWorkstationListItem;

export function useWorkstationListScreen() {
  const {
    workstations: workstationsRaw,
    fetchWorkstations,
    isLoadingWorkstations,
    hasFetchedWorkstations,
    workstationsError,
  } = useWorkstationStore();

  const workstations = useMemo(
    () => workstationsRaw.map((ws) => toWorkstationData(ws)),
    [workstationsRaw],
  );

  const { fetchProjects, projects } = useProjectStore();
  const { currentUserProfile } = useAuthStore();
  const token = useAuthStore((s) => s.token);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'production' | 'design'>('all');
  const navigate = useNavigate();

  const [isMobile] = useMediaQuery(['(max-width: 768px)']);
  const [isAtLeastSm] = useMediaQuery(['(min-width: 480px)']);
  const [isAtLeastLg] = useMediaQuery(['(min-width: 992px)']);
  const [isAtLeastXl] = useMediaQuery(['(min-width: 1440px)']);
  const { isExpanded } = useSidebarStore();

  const gridTemplateColumns = useMemo(() => {
    if (!isAtLeastSm) return 'minmax(0, 1fr)';
    if (!isAtLeastLg) return 'repeat(2, minmax(0, 1fr))';
    if (!isAtLeastXl && isExpanded) return 'repeat(3, minmax(0, 1fr))';
    return 'repeat(4, minmax(0, 1fr))';
  }, [isAtLeastSm, isAtLeastLg, isAtLeastXl, isExpanded]);

  useEffect(() => {
    if (currentUserProfile?.role === 'STAFF') {
      const assignedStations = currentUserProfile.stations || [];
      if (assignedStations.length > 0) {
        navigate(`/workstation/${assignedStations[0].id}`, { replace: true });
      } else {
        navigate('/staff/no-workstation', { replace: true });
      }
    }
  }, [currentUserProfile, navigate]);

  useEffect(() => {
    if (currentUserProfile?.role !== 'STAFF' && token) {
      const loadData = async () => {
        if (projects.length === 0) await fetchProjects(token);
        await fetchWorkstations(token);
      };
      loadData();
    }
  }, [fetchWorkstations, fetchProjects, currentUserProfile, token, projects.length]);

  const normalizedSearch = search.trim().toLowerCase();

  const isDesignCategory = (category?: string) =>
    !!category && category.toLowerCase().includes('design');

  const designStations = workstations.filter((ws) => isDesignCategory(ws.category));
  const productionStations = workstations.filter((ws) => !isDesignCategory(ws.category));

  const applySearch = (list: WorkstationData[]): WorkstationData[] =>
    normalizedSearch.length === 0
      ? list
      : list.filter((ws) => {
          const name = ws.name?.toLowerCase() ?? '';
          const adminName = ws.adminName?.toLowerCase() ?? '';
          const adminRole = ws.adminRole?.toLowerCase() ?? '';
          return (
            name.includes(normalizedSearch) ||
            adminName.includes(normalizedSearch) ||
            adminRole.includes(normalizedSearch)
          );
        });

  const designWorkstations: DesignWorkstationListItem[] = applySearch(designStations).map(
    (ws) => ({ ...ws, isDesign: true as const }),
  );

  const allWorkstations: WorkstationListItem[] =
    filter === 'design'
      ? designWorkstations
      : filter === 'production'
        ? applySearch(productionStations)
        : [...designWorkstations, ...applySearch(productionStations)];

  return {
    allWorkstations,
    search,
    setSearch,
    filter,
    setFilter,
    isLoadingWorkstations,
    hasFetchedWorkstations,
    workstationsError,
    isMobile,
    gridTemplateColumns,
  };
}
