import { useRef, useEffect, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Box, Flex, Spinner, Text } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Filter } from '../ui/Filter';
import { TransferCard, resolveTransferStation } from './TransferCard';
import { PendingJobCard, type PendingJobEntryMobile } from './PendingJobCard';
import { PausedProjectCard, getPauseStationName } from './PausedProjectCard';
import { PendingDesignCard, getDesignStationName, getDesignReviewRowId } from './PendingDesignCard';
import { getTransferId, type TransferApiResponse } from '../../api/transfers';
import type { ProjectApiResponse } from '../../api/projects';
import type { DesignReviewApiResponse } from '../../api/designReviews';

export type { PendingJobEntryMobile };

const TABS = ['Pending design jobs', 'Pending production jobs', 'Pending transfers', 'Paused projects', 'Pending designs'] as const;
type TabId = (typeof TABS)[number];

interface PendingOrdersMobileProps {
  orders: TransferApiResponse[];
  isLoading?: boolean;
  onApprove: (order: TransferApiResponse) => void;
  onReject: (order: TransferApiResponse, reason?: string) => void;
  onStartJobTransfer?: (order: TransferApiResponse, e: React.MouseEvent) => void;
  actingTransferId: string | null;
  isApprovePending: boolean;
  isRejectPending: boolean;
  pendingDesignJobs?: PendingJobEntryMobile[];
  pendingProductionJobs?: PendingJobEntryMobile[];
  isLoadingPendingJobs?: boolean;
  pausedProjects?: ProjectApiResponse[];
  isLoadingPaused?: boolean;
  onApprovePause?: (projectId: string) => void;
  onRejectPause?: (projectId: string, reason?: string) => void;
  actingPauseProjectId?: string | null;
  isPauseApprovePending?: boolean;
  isPauseRejectPending?: boolean;
  workstations?: { id: string; name: string; category?: string }[];
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
  pendingDesignReviews?: DesignReviewApiResponse[];
  isLoadingDesignReviews?: boolean;
  onApproveDesign?: (review: DesignReviewApiResponse, toStationId?: string, reassignToUserId?: string) => void;
  onRejectDesign?: (review: DesignReviewApiResponse, reason?: string) => void;
  actingDesignReviewId?: string | null;
  showMarkDesignComplete?: boolean;
  onMarkDesignComplete?: (review: DesignReviewApiResponse) => void;
  actingMarkDesignCompleteProjectId?: string | null;
}

export const PendingOrdersMobile = ({
  orders,
  isLoading = false,
  onApprove,
  onReject,
  onStartJobTransfer,
  actingTransferId,
  isApprovePending,
  isRejectPending,
  pendingDesignJobs = [],
  pendingProductionJobs = [],
  isLoadingPendingJobs = false,
  pausedProjects = [],
  isLoadingPaused = false,
  onApprovePause,
  onRejectPause,
  actingPauseProjectId,
  isPauseApprovePending,
  isPauseRejectPending,
  workstations = [],
  personnels = [],
  pendingDesignReviews = [],
  isLoadingDesignReviews = false,
  onApproveDesign,
  onRejectDesign,
  actingDesignReviewId,
}: PendingOrdersMobileProps) => {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('Pending design jobs');
  const [filterStation, setFilterStation] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterPos, setFilterPos] = useState<{ top: number; right: number } | null>(null);
  const filterBtnRef = useRef<HTMLDivElement>(null);
  const filterPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setFilterStation(''); }, [activeTab]);

  useEffect(() => {
    if (!filterOpen) return;
    const handle = (e: MouseEvent) => {
      if (filterPanelRef.current?.contains(e.target as Node) || filterBtnRef.current?.contains(e.target as Node)) return;
      setFilterOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [filterOpen]);

  const stationOptions = useMemo(() => {
    if (activeTab === 'Pending transfers')
      return [...new Set(orders.map((o) => resolveTransferStation(o.toStation, workstations)).filter((n) => n !== '—'))];
    if (activeTab === 'Pending design jobs')
      return [...new Set(pendingDesignJobs.map((j) => j.station.name))];
    if (activeTab === 'Pending production jobs')
      return [...new Set(pendingProductionJobs.map((j) => j.station.name))];
    if (activeTab === 'Paused projects')
      return [...new Set(pausedProjects.map((p) => getPauseStationName(p, workstations)).filter((n) => n !== '—'))];
    if (activeTab === 'Pending designs')
      return [...new Set(pendingDesignReviews.map((r) => getDesignStationName(r.station)).filter((n) => n !== '—'))];
    return [];
  }, [activeTab, orders, pendingDesignJobs, pendingProductionJobs, pausedProjects, pendingDesignReviews, workstations]);

  const q = search.trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    let list = orders;
    if (q) list = list.filter((o) => { const name = typeof o.project === 'object' && o.project?.projectName ? o.project.projectName : ''; return name.toLowerCase().includes(q); });
    if (filterStation) list = list.filter((o) => resolveTransferStation(o.toStation, workstations) === filterStation);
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
    if (filterStation) list = list.filter((p) => getPauseStationName(p, workstations) === filterStation);
    return list;
  }, [pausedProjects, q, filterStation, workstations]);

  const filteredDesigns = useMemo(() => {
    let list = pendingDesignReviews;
    if (q) list = list.filter((r) => { const p = r.project; const name = typeof p === 'object' && p?.projectName ? p.projectName : ''; return name.toLowerCase().includes(q); });
    if (filterStation) list = list.filter((r) => getDesignStationName(r.station) === filterStation);
    return list;
  }, [pendingDesignReviews, q, filterStation]);

  const isTabLoading =
    (activeTab === 'Pending transfers' && isLoading) ||
    ((activeTab === 'Pending design jobs' || activeTab === 'Pending production jobs') && isLoadingPendingJobs) ||
    (activeTab === 'Paused projects' && isLoadingPaused) ||
    (activeTab === 'Pending designs' && isLoadingDesignReviews);

  const counts: Record<TabId, number> = {
    'Pending design jobs': pendingDesignJobs.length,
    'Pending production jobs': pendingProductionJobs.length,
    'Pending transfers': orders.length,
    'Paused projects': pausedProjects.length,
    'Pending designs': pendingDesignReviews.length,
  };

  return (
    <Box bg="white" minH="100vh">
      <Box pt={7} pb={3}>
        <Text fontSize="24px" fontWeight={600} color="#111723" mb={4}>Pending approvals</Text>
        <Flex gap={2} align="center" mb={4}>
          <Meta4ERPInputField
            flex={1} placeholder="Search by project name"
            value={search} onChange={(e) => setSearch(e.target.value)}
          />
          <Box ref={filterBtnRef} position="relative" flexShrink={0}>
            <Box position="relative" display="inline-block">
              <Filter onClick={() => {
                if (!filterOpen && filterBtnRef.current) {
                  const rect = filterBtnRef.current.getBoundingClientRect();
                  setFilterPos({ top: rect.bottom + 6, right: window.innerWidth - rect.right });
                }
                setFilterOpen((p) => !p);
              }} />
              {filterStation && (
                <Box position="absolute" top="-4px" right="-4px" w="10px" h="10px" borderRadius="full" bg="#1447E6" border="2px solid white" />
              )}
            </Box>
            {filterOpen && filterPos && stationOptions.length > 0 && createPortal(
              <Box
                ref={filterPanelRef}
                position="fixed" style={{ top: `${filterPos.top}px`, right: `${filterPos.right}px` }}
                bg="white" border="1px solid #E2E8F0" borderRadius="12px"
                boxShadow="0 8px 24px rgba(0,0,0,0.12)" zIndex={9999} minW="200px" p={3}
              >
                <Text fontSize="12px" fontWeight={600} color="#4A5565" mb={2} textTransform="uppercase" letterSpacing="0.05em">Station</Text>
                <Flex direction="column" gap={1}>
                  {filterStation && (
                    <Box px={3} py={1.5} borderRadius="full" cursor="pointer" bg="#F1F5F9" onClick={() => { setFilterStation(''); setFilterOpen(false); }}>
                      <Text fontSize="13px" color="#4A5565">Clear filter</Text>
                    </Box>
                  )}
                  {stationOptions.map((s) => (
                    <Box key={s} px={3} py={1.5} borderRadius="full" cursor="pointer"
                      bg={filterStation === s ? '#102A3C' : '#F1F5F9'}
                      onClick={() => { setFilterStation(filterStation === s ? '' : s); setFilterOpen(false); }}
                    >
                      <Text fontSize="13px" color={filterStation === s ? 'white' : '#111723'} fontWeight={filterStation === s ? 600 : 400}>{s}</Text>
                    </Box>
                  ))}
                </Flex>
              </Box>,
              document.body,
            )}
          </Box>
        </Flex>
      </Box>

      <Flex overflowX="auto" gap={2} pb={3} css={{ '&::-webkit-scrollbar': { display: 'none' }, scrollbarWidth: 'none' }}>
        {TABS.map((tab) => {
          const isActive = tab === activeTab;
          const count = counts[tab];
          return (
            <Box key={tab} flexShrink={0} px={5} py={2.5} borderRadius="full"
              bg={isActive ? '#102A3C' : '#F1F5F9'} cursor="pointer" onClick={() => setActiveTab(tab)}
            >
              <Text fontSize="13px" fontWeight={500} color={isActive ? 'white' : '#4A5565'} whiteSpace="nowrap">
                {tab}{count > 0 ? ` (${count})` : ''}
              </Text>
            </Box>
          );
        })}
      </Flex>

      <Box py={4}>
        {isTabLoading ? (
          <Flex py={8} justify="center" align="center" gap={3}>
            <Spinner size="lg" />
            <Text color="#4A5565">Loading...</Text>
          </Flex>
        ) : activeTab === 'Pending transfers' ? (
          filteredOrders.length === 0 ? (
            <Box py={8}><Text color="#4A5565" textAlign="center">{orders.length === 0 ? 'No pending transfer orders.' : 'No orders match your search.'}</Text></Box>
          ) : filteredOrders.map((order) => (
            <TransferCard
              key={getTransferId(order)} order={order}
              onApprove={() => onApprove(order)}
              onReject={(reason) => onReject(order, reason)}
              onStartJob={onStartJobTransfer ? (e) => onStartJobTransfer(order, e) : undefined}
              personnels={personnels}
              isApproving={isApprovePending && actingTransferId === getTransferId(order)}
              isRejecting={isRejectPending && actingTransferId === getTransferId(order)}
            />
          ))
        ) : activeTab === 'Pending design jobs' ? (
          filteredDesignJobs.length === 0 ? (
            <Box py={8}><Text color="#4A5565" textAlign="center">{pendingDesignJobs.length === 0 ? 'No pending design jobs.' : 'No design jobs match your search.'}</Text></Box>
          ) : filteredDesignJobs.map((job) => (
            <PendingJobCard key={`${job.project.id}-${job.stationId}`} job={job} workstations={workstations} personnels={personnels} />
          ))
        ) : activeTab === 'Pending production jobs' ? (
          filteredProductionJobs.length === 0 ? (
            <Box py={8}><Text color="#4A5565" textAlign="center">{pendingProductionJobs.length === 0 ? 'No pending production jobs.' : 'No production jobs match your search.'}</Text></Box>
          ) : filteredProductionJobs.map((job) => (
            <PendingJobCard key={`${job.project.id}-${job.stationId}`} job={job} workstations={workstations} personnels={personnels} />
          ))
        ) : activeTab === 'Paused projects' ? (
          filteredPaused.length === 0 ? (
            <Box py={8}><Text color="#4A5565" textAlign="center">{pausedProjects.length === 0 ? 'No pending pause requests.' : 'No pause requests match your search.'}</Text></Box>
          ) : filteredPaused.map((project) => (
            <PausedProjectCard
              key={project._id} project={project}
              onApprove={() => onApprovePause?.(project._id)}
              onReject={(reason) => onRejectPause?.(project._id, reason)}
              personnels={personnels}
              isApproving={isPauseApprovePending && actingPauseProjectId === project._id}
              isRejecting={isPauseRejectPending && actingPauseProjectId === project._id}
            />
          ))
        ) : activeTab === 'Pending designs' ? (
          filteredDesigns.length === 0 ? (
            <Box py={8}><Text color="#4A5565" textAlign="center">{pendingDesignReviews.length === 0 ? 'No pending design reviews.' : 'No design reviews match your search.'}</Text></Box>
          ) : filteredDesigns.map((review) => (
            <PendingDesignCard
              key={getDesignReviewRowId(review)} review={review}
              workstations={workstations} personnels={personnels}
              onApprove={(toStationId, reassignToUserId) => onApproveDesign?.(review, toStationId, reassignToUserId)}
              onReject={(reason) => onRejectDesign?.(review, reason)}
              isActing={actingDesignReviewId === getDesignReviewRowId(review)}
            />
          ))
        ) : null}
      </Box>
    </Box>
  );
};
