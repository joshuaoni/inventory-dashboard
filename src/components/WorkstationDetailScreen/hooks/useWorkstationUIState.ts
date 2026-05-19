import { useState, useLayoutEffect, useEffect, useRef } from 'react';
import type { Project } from '../../../store/projectStore';
import {
  STANDARD_TABS,
  FULFILLMENT_TABS,
  OMOLE_FINISHED_STORE_TABS,
} from '../constants';
import { isFulfillmentWorkstationName, isOmoleFinishedStoreName } from '../helpers';

interface UseWorkstationUIStateParams {
  workstationId: string | undefined;
  workstationName: string | undefined;
  isFulfillmentWorkstation: boolean;
  isOmoleFinishedStore: boolean;
  isDesignWorkstationRoute: boolean;
}

export function useWorkstationUIState({
  workstationId,
  workstationName,
  isFulfillmentWorkstation,
  isOmoleFinishedStore,
  isDesignWorkstationRoute,
}: UseWorkstationUIStateParams) {
  const [activeTab, setActiveTab] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkMenuOpen, setBulkMenuOpen] = useState(false);
  const [bulkMenuPos, setBulkMenuPos] = useState<{ top: number; left: number } | null>(null);
  const bulkBtnRef = useRef<HTMLDivElement>(null);
  const [submitDesignOpen, setSubmitDesignOpen] = useState(false);
  const [submitDesignProjectId, setSubmitDesignProjectId] = useState<string | undefined>(undefined);
  const [deliverTarget, setDeliverTarget] = useState<Project | null>(null);

  useLayoutEffect(() => {
    if (!workstationName) return;
    if (isFulfillmentWorkstationName(workstationName)) setActiveTab('Pending Delivery');
    else if (isOmoleFinishedStoreName(workstationName)) setActiveTab('In Progress');
    else setActiveTab('All');
  }, [workstationId, workstationName]);

  useEffect(() => {
    // Design workstations have dynamic tabs — skip validation to avoid resetting
    if (isDesignWorkstationRoute) return;
    const valid = isFulfillmentWorkstation
      ? (FULFILLMENT_TABS as readonly string[]).includes(activeTab)
      : isOmoleFinishedStore
        ? (OMOLE_FINISHED_STORE_TABS as readonly string[]).includes(activeTab)
        : (STANDARD_TABS as readonly string[]).includes(activeTab);
    if (valid) return;
    if (isFulfillmentWorkstation) setActiveTab('Pending Delivery');
    else if (isOmoleFinishedStore) setActiveTab('In Progress');
    else setActiveTab('All');
  }, [workstationId, activeTab, isFulfillmentWorkstation, isOmoleFinishedStore, isDesignWorkstationRoute]);

  const tabs = isFulfillmentWorkstation
    ? [...FULFILLMENT_TABS]
    : isOmoleFinishedStore
      ? [...OMOLE_FINISHED_STORE_TABS]
      : isDesignWorkstationRoute
        ? ['All'] // design tabs are dynamic; use designTabList from useWorkstationProjects
        : [...STANDARD_TABS];

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSearch('');
    setSelectedIds([]);
  };

  return {
    tabs,
    activeTab,
    setActiveTab,
    handleTabChange,
    search,
    setSearch,
    selectedIds,
    setSelectedIds,
    bulkMenuOpen,
    setBulkMenuOpen,
    bulkMenuPos,
    setBulkMenuPos,
    bulkBtnRef,
    submitDesignOpen,
    setSubmitDesignOpen,
    submitDesignProjectId,
    setSubmitDesignProjectId,
    deliverTarget,
    setDeliverTarget,
  };
}
