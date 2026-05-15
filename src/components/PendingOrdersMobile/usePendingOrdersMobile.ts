import { useRef, useEffect, useState, useMemo } from "react";
import { resolveTransferStation } from "./TransferCard";
import { getPauseStationName } from "./PausedProjectCard";
import { getDesignStationName } from "./PendingDesignCard";
import type { TransferApiResponse } from "../../api/transfers";
import type { ProjectApiResponse } from "../../api/projects";
import type { DesignReviewApiResponse } from "../../api/designReviews";
import type { PendingJobEntryMobile } from "./PendingJobCard";

export const TABS = [
  "Design Queue",
  "Design Approval",
  "Production Queue",
  "Production Transfers",
  "Paused Requests",
] as const;
export type TabId = (typeof TABS)[number];

interface UsePendingOrdersMobileOptions {
  orders: TransferApiResponse[];
  pendingDesignJobs: PendingJobEntryMobile[];
  pendingProductionJobs: PendingJobEntryMobile[];
  pausedProjects: ProjectApiResponse[];
  pendingDesignReviews: DesignReviewApiResponse[];
  workstations: { id: string; name: string; category?: string }[];
  isLoading: boolean;
  isLoadingPendingJobs: boolean;
  isLoadingPaused: boolean;
  isLoadingDesignReviews: boolean;
}

export function usePendingOrdersMobile({
  orders,
  pendingDesignJobs,
  pendingProductionJobs,
  pausedProjects,
  pendingDesignReviews,
  workstations,
  isLoading,
  isLoadingPendingJobs,
  isLoadingPaused,
  isLoadingDesignReviews,
}: UsePendingOrdersMobileOptions) {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("Design Queue");
  const [filterStation, setFilterStation] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterPos, setFilterPos] = useState<{ top: number; right: number } | null>(null);
  const filterBtnRef = useRef<HTMLDivElement>(null);
  const filterPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setFilterStation("");
  }, [activeTab]);

  useEffect(() => {
    if (!filterOpen) return;
    const handle = (e: MouseEvent) => {
      if (
        filterPanelRef.current?.contains(e.target as Node) ||
        filterBtnRef.current?.contains(e.target as Node)
      )
        return;
      setFilterOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [filterOpen]);

  const stationOptions = useMemo(() => {
    if (activeTab === "Production Transfers")
      return [
        ...new Set(
          orders
            .map((o) => resolveTransferStation(o.toStation, workstations))
            .filter((n) => n !== "—"),
        ),
      ];
    if (activeTab === "Design Queue")
      return [...new Set(pendingDesignJobs.map((j) => j.station.name))];
    if (activeTab === "Production Queue")
      return [...new Set(pendingProductionJobs.map((j) => j.station.name))];
    if (activeTab === "Paused Requests")
      return [
        ...new Set(
          pausedProjects
            .map((p) => getPauseStationName(p, workstations))
            .filter((n) => n !== "—"),
        ),
      ];
    if (activeTab === "Design Approval")
      return [
        ...new Set(
          pendingDesignReviews
            .map((r) => getDesignStationName(r.station))
            .filter((n) => n !== "—"),
        ),
      ];
    return [];
  }, [
    activeTab,
    orders,
    pendingDesignJobs,
    pendingProductionJobs,
    pausedProjects,
    pendingDesignReviews,
    workstations,
  ]);

  const q = search.trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    let list = orders;
    if (q)
      list = list.filter((o) => {
        const name =
          typeof o.project === "object" && o.project?.projectName ? o.project.projectName : "";
        return name.toLowerCase().includes(q);
      });
    if (filterStation)
      list = list.filter(
        (o) => resolveTransferStation(o.toStation, workstations) === filterStation,
      );
    return list;
  }, [orders, q, filterStation, workstations]);

  const filteredDesignJobs = useMemo(() => {
    let list = pendingDesignJobs;
    if (q) list = list.filter((j) => j.project.name.toLowerCase().includes(q));
    if (filterStation) list = list.filter((j) => j.station.name === filterStation);
    return list;
  }, [pendingDesignJobs, q, filterStation]);

  const filteredProductionJobs = useMemo(() => {
    let list = pendingProductionJobs;
    if (q) list = list.filter((j) => j.project.name.toLowerCase().includes(q));
    if (filterStation) list = list.filter((j) => j.station.name === filterStation);
    return list;
  }, [pendingProductionJobs, q, filterStation]);

  const filteredPaused = useMemo(() => {
    let list = pausedProjects;
    if (q) list = list.filter((p) => p.projectName.toLowerCase().includes(q));
    if (filterStation)
      list = list.filter((p) => getPauseStationName(p, workstations) === filterStation);
    return list;
  }, [pausedProjects, q, filterStation, workstations]);

  const filteredDesigns = useMemo(() => {
    let list = pendingDesignReviews;
    if (q)
      list = list.filter((r) => {
        const p = r.project;
        const name =
          typeof p === "object" && p?.projectName ? p.projectName : "";
        return name.toLowerCase().includes(q);
      });
    if (filterStation)
      list = list.filter((r) => getDesignStationName(r.station) === filterStation);
    return list;
  }, [pendingDesignReviews, q, filterStation]);

  const isTabLoading =
    (activeTab === "Production Transfers" && isLoading) ||
    ((activeTab === "Design Queue" || activeTab === "Production Queue") &&
      isLoadingPendingJobs) ||
    (activeTab === "Paused Requests" && isLoadingPaused) ||
    (activeTab === "Design Approval" && isLoadingDesignReviews);

  const counts: Record<TabId, number> = {
    "Design Queue": pendingDesignJobs.length,
    "Production Queue": pendingProductionJobs.length,
    "Production Transfers": orders.length,
    "Paused Requests": pausedProjects.length,
    "Design Approval": pendingDesignReviews.length,
  };

  const openFilter = () => {
    if (!filterOpen && filterBtnRef.current) {
      const rect = filterBtnRef.current.getBoundingClientRect();
      setFilterPos({ top: rect.bottom + 6, right: window.innerWidth - rect.right });
    }
    setFilterOpen((p) => !p);
  };

  return {
    search,
    setSearch,
    activeTab,
    setActiveTab,
    filterStation,
    setFilterStation,
    filterOpen,
    setFilterOpen,
    filterPos,
    filterBtnRef,
    filterPanelRef,
    stationOptions,
    filteredOrders,
    filteredDesignJobs,
    filteredProductionJobs,
    filteredPaused,
    filteredDesigns,
    isTabLoading,
    counts,
    openFilter,
  };
}
