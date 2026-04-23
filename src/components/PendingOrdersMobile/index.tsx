import { useMemo, useRef, useEffect, useState } from 'react';
import { Box, Flex, Spinner, Text, Button, Textarea, Portal, Link } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { PendingTransferOrder } from './PendingTransferOrder';
import type { TransferApiResponse } from '../../api/transfers';
import type { ProjectApiResponse } from '../../api/projects';
import {
  getDesignReviewRowId,
  type DesignReviewApiResponse,
} from '../../api/designReviews';
import { useWorkstationStore } from '../../store/workstationStore';

const TABS = ['Pending jobs', 'Pending transfers', 'Paused projects', 'Pending designs'] as const;
type TabId = (typeof TABS)[number];

const ThreeDotsIcon = () => (
  <Box as="span" display="inline-block" cursor="pointer" _hover={{ opacity: 0.7 }}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="5" r="2" fill="#4A5565" />
      <circle cx="12" cy="12" r="2" fill="#4A5565" />
      <circle cx="12" cy="19" r="2" fill="#4A5565" />
    </svg>
  </Box>
);

export interface PendingJobEntryMobile {
  project: { id: string; name: string; idTag: string };
  station: { id: string; name: string };
  stationId: string;
  onStartJob: (e: React.MouseEvent) => void;
}

interface PendingOrdersMobileProps {
  orders: TransferApiResponse[];
  isLoading?: boolean;
  onApprove: (order: TransferApiResponse) => void;
  onReject: (order: TransferApiResponse, reason?: string) => void;
  actingTransferId: string | null;
  isApprovePending: boolean;
  isRejectPending: boolean;
  pendingJobs?: PendingJobEntryMobile[];
  isLoadingPendingJobs?: boolean;
  pausedProjects?: ProjectApiResponse[];
  isLoadingPaused?: boolean;
  onApprovePause?: (projectId: string) => void;
  onRejectPause?: (projectId: string, reason?: string) => void;
  actingPauseProjectId?: string | null;
  isPauseApprovePending?: boolean;
  isPauseRejectPending?: boolean;
  pendingDesignReviews?: DesignReviewApiResponse[];
  isLoadingDesignReviews?: boolean;
  onApproveDesign?: (review: DesignReviewApiResponse) => void;
  onRejectDesign?: (review: DesignReviewApiResponse, reason?: string) => void;
  actingDesignReviewId?: string | null;
  /** Admin only: mark design phase complete for the project. */
  showMarkDesignComplete?: boolean;
  onMarkDesignComplete?: (review: DesignReviewApiResponse) => void;
  actingMarkDesignCompleteProjectId?: string | null;
}

function filterByProjectSearch(
  list: TransferApiResponse[],
  search: string
): TransferApiResponse[] {
  if (!search.trim()) return list;
  const q = search.trim().toLowerCase();
  return list.filter((o) => {
    const name =
      typeof o.project === 'object' && o.project?.projectName
        ? o.project.projectName
        : '';
    return name.toLowerCase().includes(q);
  });
}

function getRequesterName(p: ProjectApiResponse): string {
  const req = p.pauseRequest?.requestedBy;
  if (!req) return '—';
  if (typeof req === 'string') return req;
  const parts = [req.firstName, req.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : req.email ?? '—';
}

function getStationName(
  p: ProjectApiResponse,
  workstations: { id: string; name?: string }[]
): string {
  const sid = p.pauseRequest?.stationId;
  if (!sid) return '—';
  if (typeof sid === 'object' && sid.name) return sid.name;
  const id = typeof sid === 'string' ? sid : sid._id;
  const ws = workstations.find((w) => w.id === id);
  return ws?.name || '—';
}

// Mobile reject-with-reason modal
const MobileRejectModal = ({
  projectName,
  onClose,
  onConfirm,
  title = 'Reject pause request',
  description = 'Reject the pause request for',
}: {
  projectName: string;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
  title?: string;
  description?: string;
}) => {
  const [reason, setReason] = useState('');

  return (
    <Portal>
      <Box
        position="fixed"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="rgba(0,0,0,0.35)"
        zIndex={10000}
        display="flex"
        alignItems="center"
        justifyContent="center"
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius="12px"
          p={5}
          maxW="92%"
          w="100%"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            {title}
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            {description} <strong>{projectName}</strong>.
          </Text>
          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Reason (optional)
          </Text>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why is this request being rejected?"
            fontSize="13px"
            borderColor="#E2E8F0"
            color="#111723"
            rows={3}
            mb={3}
          />
          <Flex gap={2} justifyContent="flex-end">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              size="sm"
              bg="#E07070"
              color="white"
              _hover={{ bg: '#C55' }}
              onClick={() => {
                onConfirm(reason || undefined);
                onClose();
              }}
            >
              Reject
            </Button>
          </Flex>
        </Box>
      </Box>
    </Portal>
  );
};

// Mobile card for a paused project
const PausedProjectCard = ({
  project,
  onApprove,
  onReject,
  isApproving,
  isRejecting,
  workstations,
}: {
  project: ProjectApiResponse;
  onApprove: () => void;
  onReject: (reason?: string) => void;
  isApproving: boolean;
  isRejecting: boolean;
  workstations: { id: string; name?: string }[];
}) => {
  const [showReject, setShowReject] = useState(false);

  return (
    <>
      <Box
        bg="#F8F8F8"
        border="1px solid #E5E5E5"
        borderRadius="xl"
        overflow="hidden"
        p={0}
        mb={4}
        boxShadow="md"
      >
        <Box p={4}>
          <Text fontSize="18px" fontWeight={400} color="#111723">
            {project.projectName}
          </Text>
        </Box>
        <Box bg="white" p={4} spaceY={3}>
          <Box>
            <Text color="#091A23" fontWeight={500} fontSize="14px">
              Requested by
            </Text>
            <Text fontSize="14px" color="#4A5565">
              {getRequesterName(project)}
            </Text>
          </Box>
          <Box>
            <Text color="#091A23" fontWeight={500} fontSize="14px">
              Station
            </Text>
            <Text fontSize="14px" color="#4A5565">
              {getStationName(project, workstations)}
            </Text>
          </Box>
          {project.pauseRequest?.reason && (
            <Box>
              <Text color="#091A23" fontWeight={500} fontSize="14px">
                Reason
              </Text>
              <Text fontSize="14px" color="#4A5565">
                {project.pauseRequest.reason}
              </Text>
            </Box>
          )}
          <Flex gap={5}>
            <Button
              w="50%"
              px={5}
              py={3}
              bg="#111723"
              color="white"
              borderRadius="8px"
              disabled={isRejecting}
              onClick={onApprove}
              _hover={{ bg: '#2d3748' }}
              loading={isApproving}
            >
              <Text fontSize="14px" textAlign="center">
                Approve pause
              </Text>
            </Button>
            <Button
              w="50%"
              px={5}
              py={3}
              bg="white"
              color="#111723"
              border="1px solid #111723"
              borderRadius="8px"
              disabled={isApproving}
              onClick={() => setShowReject(true)}
              _hover={{ bg: 'gray.50' }}
              loading={isRejecting}
            >
              <Text fontSize="14px" textAlign="center">
                Reject pause
              </Text>
            </Button>
          </Flex>
        </Box>
      </Box>
      {showReject && (
        <MobileRejectModal
          projectName={project.projectName}
          onClose={() => setShowReject(false)}
          onConfirm={(reason) => onReject(reason)}
        />
      )}
    </>
  );
};

function getDesignProjectName(r: DesignReviewApiResponse): string {
  const p = r.project;
  if (typeof p === 'object' && p?.projectName) return p.projectName;
  if (typeof p === 'object' && p?.projectCode) return p.projectCode;
  return typeof p === 'string' ? p : '—';
}

function getDesignProjectId(r: DesignReviewApiResponse): string | undefined {
  const p = r.project;
  if (!p) return undefined;
  if (typeof p === 'string') return p;
  return p.id ?? p._id;
}

function getDesignStationName(station: DesignReviewApiResponse['station'] | undefined): string {
  if (!station) return '—';
  if (typeof station === 'object' && station?.name) return station.name;
  return typeof station === 'string' ? station : '—';
}

function getDesignSubmittedByName(r: DesignReviewApiResponse): string {
  const u = r.submittedBy;
  if (!u || typeof u === 'string') return '—';
  const parts = [u.firstName, u.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : u.email ?? '—';
}

// Mobile card for a pending design review
const PendingDesignCard = ({
  review,
  onApprove,
  onReject,
  isApproving,
  isRejecting,
  showMarkDesignComplete,
  onMarkDesignComplete,
  isMarkingDesignComplete,
}: {
  review: DesignReviewApiResponse;
  onApprove: () => void;
  onReject: (reason?: string) => void;
  isApproving: boolean;
  isRejecting: boolean;
  showMarkDesignComplete?: boolean;
  onMarkDesignComplete?: () => void;
  isMarkingDesignComplete?: boolean;
}) => {
  const [showReject, setShowReject] = useState(false);

  return (
    <>
      <Box
        bg="#F8F8F8"
        border="1px solid #E5E5E5"
        borderRadius="xl"
        overflow="hidden"
        p={0}
        mb={4}
        boxShadow="md"
      >
        <Box p={4}>
          <Text fontSize="18px" fontWeight={400} color="#111723">
            {getDesignProjectName(review)}
          </Text>
        </Box>
        <Box bg="white" p={4} spaceY={3}>
          <Box>
            <Text color="#091A23" fontWeight={500} fontSize="14px">
              Station
            </Text>
            <Text fontSize="14px" color="#4A5565">
              {getDesignStationName(review.station)}
            </Text>
          </Box>
          <Box>
            <Text color="#091A23" fontWeight={500} fontSize="14px">
              Submitted by
            </Text>
            <Text fontSize="14px" color="#4A5565">
              {getDesignSubmittedByName(review)}
            </Text>
          </Box>
          <Box>
            <Text color="#091A23" fontWeight={500} fontSize="14px">
              Send to
            </Text>
            <Text fontSize="14px" color="#4A5565">
              {getDesignStationName(review.requestedToStation)}
            </Text>
          </Box>
          <Box>
            <Text color="#091A23" fontWeight={500} fontSize="14px">
              Design link
            </Text>
            <Link
              href={review.link}
              target="_blank"
              rel="noopener noreferrer"
              fontSize="14px"
              color="#1447E6"
              _hover={{ textDecoration: 'underline' }}
            >
              Open design
            </Link>
          </Box>
          {review.comment && (
            <Box>
              <Text color="#091A23" fontWeight={500} fontSize="14px">
                Comment
              </Text>
              <Text fontSize="14px" color="#4A5565">
                {review.comment}
              </Text>
            </Box>
          )}
          <Flex gap={5}>
            <Button
              w="50%"
              px={5}
              py={3}
              bg="#111723"
              color="white"
              borderRadius="8px"
              disabled={isRejecting || isMarkingDesignComplete}
              onClick={onApprove}
              _hover={{ bg: '#2d3748' }}
              loading={isApproving}
            >
              <Text fontSize="14px" textAlign="center">
                Accept
              </Text>
            </Button>
            <Button
              w="50%"
              px={5}
              py={3}
              bg="white"
              color="#111723"
              border="1px solid #111723"
              borderRadius="8px"
              disabled={isApproving || isMarkingDesignComplete}
              onClick={() => setShowReject(true)}
              _hover={{ bg: 'gray.50' }}
              loading={isRejecting}
            >
              <Text fontSize="14px" textAlign="center">
                Reject
              </Text>
            </Button>
          </Flex>
          {showMarkDesignComplete && onMarkDesignComplete && (
            <Button
              w="100%"
              mt={3}
              px={5}
              py={3}
              bg="white"
              color="#1447E6"
              border="1px solid #1447E6"
              borderRadius="8px"
              disabled={isApproving || isRejecting}
              onClick={onMarkDesignComplete}
              _hover={{ bg: '#EFF6FF' }}
              loading={isMarkingDesignComplete}
            >
              <Text fontSize="14px" textAlign="center">
                Complete design process
              </Text>
            </Button>
          )}
        </Box>
      </Box>
      {showReject && (
        <MobileRejectModal
          projectName={getDesignProjectName(review)}
          title="Reject design review"
          description="Reject the design for"
          onClose={() => setShowReject(false)}
          onConfirm={(reason) => {
            onReject(reason);
            setShowReject(false);
          }}
        />
      )}
    </>
  );
};

export const PendingOrdersMobile = ({
  orders,
  isLoading = false,
  onApprove,
  onReject,
  actingTransferId,
  isApprovePending,
  isRejectPending,
  pausedProjects = [],
  isLoadingPaused = false,
  onApprovePause,
  onRejectPause,
  actingPauseProjectId,
  isPauseApprovePending = false,
  isPauseRejectPending = false,
  pendingJobs = [],
  isLoadingPendingJobs = false,
  pendingDesignReviews = [],
  isLoadingDesignReviews = false,
  onApproveDesign,
  onRejectDesign,
  actingDesignReviewId = null,
  showMarkDesignComplete = false,
  onMarkDesignComplete,
  actingMarkDesignCompleteProjectId = null,
}: PendingOrdersMobileProps) => {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<TabId>('Pending jobs');
  const [pendingJobMenuKey, setPendingJobMenuKey] = useState<string | null>(null);
  const [pendingJobMenuPos, setPendingJobMenuPos] = useState<{ top: number; left: number } | null>(null);
  const pendingJobTriggerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pendingJobMenuRef = useRef<HTMLDivElement | null>(null);
  const { workstations } = useWorkstationStore();

  useEffect(() => {
    if (!pendingJobMenuKey) return;
    const handleClick = (e: MouseEvent) => {
      if (
        pendingJobMenuRef.current &&
        !pendingJobMenuRef.current.contains(e.target as Node) &&
        pendingJobTriggerRefs.current[pendingJobMenuKey] &&
        !pendingJobTriggerRefs.current[pendingJobMenuKey]!.contains(e.target as Node)
      ) {
        setPendingJobMenuKey(null);
        setPendingJobMenuPos(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [pendingJobMenuKey]);

  const filteredOrders = useMemo(
    () => filterByProjectSearch(orders, search),
    [orders, search]
  );

  const filteredPaused = useMemo(() => {
    if (!search.trim()) return pausedProjects;
    const q = search.trim().toLowerCase();
    return pausedProjects.filter((p) =>
      p.projectName.toLowerCase().includes(q)
    );
  }, [pausedProjects, search]);

  const isTabLoading =
    (activeTab === 'Pending transfers' && isLoading) ||
    (activeTab === 'Pending jobs' && isLoadingPendingJobs) ||
    (activeTab === 'Paused projects' && isLoadingPaused) ||
    (activeTab === 'Pending designs' && isLoadingDesignReviews);

  const showPendingList = activeTab === 'Pending transfers';
  const showPendingJobsList = activeTab === 'Pending jobs';
  const showPausedList = activeTab === 'Paused projects';
  const showPendingDesignsList = activeTab === 'Pending designs';

  return (
    <Box bg="white" minH="100vh">
      <Box py={4} pb={5}>
        <Text fontSize="22px" fontWeight={600} color="#111723" mb={1}>
          Pending approvals
        </Text>
        <Text fontSize="14px" color="#4A5565" mb={3}>
          Review and approve or reject transfer and pause requests.
        </Text>

        <Meta4ERPInputField
          placeholder="Search by project name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </Box>

      <Flex bg="white" px={4} borderBottom="1px solid #D1D5DC">
        {TABS.map((tab) => {
          const isActive = tab === activeTab;
          const count =
            tab === 'Pending transfers'
              ? orders.length
              : tab === 'Pending jobs'
                ? pendingJobs.length
                : tab === 'Paused projects'
                  ? pausedProjects.length
                  : tab === 'Pending designs'
                    ? pendingDesignReviews.length
                    : 0;
          return (
            <Box
              key={tab}
              flex={1}
              py={2}
              textAlign="center"
              cursor="pointer"
              borderBottom={
                isActive ? '2px solid #1447E6' : '2px solid transparent'
              }
              onClick={() => setActiveTab(tab)}
            >
              <Text
                fontSize="14px"
                fontWeight={isActive ? 600 : 400}
                color={isActive ? '#111723' : '#4A5565'}
              >
                {tab} {count > 0 ? `(${count})` : ''}
              </Text>
            </Box>
          );
        })}
      </Flex>

      <Box bg="white" w="100%" py={4}>
        {isTabLoading ? (
          <Flex py={8} justifyContent="center" alignItems="center">
            <Spinner size="lg" />
            <Text ml={3} color="#4A5565">
              Loading...
            </Text>
          </Flex>
        ) : showPendingList && filteredOrders.length === 0 ? (
          <Box py={8}>
            <Text color="#4A5565" textAlign="center">
              {orders.length === 0
                ? 'No pending transfer orders.'
                : 'No orders match your search.'}
            </Text>
          </Box>
        ) : showPendingList ? (
          <Box mt={2}>
            {filteredOrders.map((order) => (
              <PendingTransferOrder
                key={order._id}
                order={order}
                onApprove={() => onApprove(order)}
                onReject={() => onReject(order)}
                isApproving={actingTransferId === order._id && isApprovePending}
                isRejecting={actingTransferId === order._id && isRejectPending}
              />
            ))}
          </Box>
        ) : showPendingJobsList && pendingJobs.length === 0 && !isLoadingPendingJobs ? (
          <Box py={8} px={4}>
            <Text color="#4A5565" textAlign="center">
              No pending jobs. All jobs that need to be started will appear here.
            </Text>
          </Box>
        ) : showPendingJobsList ? (
          <Box mt={2} px={2}>
            {pendingJobs.map((job) => {
              const rowKey = `${job.project.id}-${job.stationId}`;
              const menuOpen = pendingJobMenuKey === rowKey;
              const toggleMenu = (e: React.MouseEvent) => {
                e.stopPropagation();
                if (!menuOpen && pendingJobTriggerRefs.current[rowKey]) {
                  const rect = pendingJobTriggerRefs.current[rowKey]!.getBoundingClientRect();
                  setPendingJobMenuPos({ top: rect.bottom + 4, left: rect.left });
                }
                setPendingJobMenuKey(menuOpen ? null : rowKey);
              };
              return (
                <Box
                  key={rowKey}
                  borderWidth="1px"
                  borderRadius="8px"
                  borderColor="#E2E8F0"
                  p={4}
                  mb={3}
                >
                  <Flex justify="space-between" align="flex-start" mb={2}>
                    <Box flex={1}>
                      <Text fontSize="15px" fontWeight={600} color="#111723" mb={1}>
                        {job.project.name}
                      </Text>
                      <Text fontSize="12px" color="#4A5565" mb={1}>{job.project.idTag}</Text>
                      <Text fontSize="13px" color="#4A5565">Station: {job.station.name}</Text>
                    </Box>
                    <Box
                      ref={(el: HTMLDivElement | null) => { pendingJobTriggerRefs.current[rowKey] = el; }}
                      onClick={toggleMenu}
                      display="inline-block"
                      cursor="pointer"
                    >
                      <ThreeDotsIcon />
                    </Box>
                  </Flex>
                  {menuOpen && pendingJobMenuPos && (
                    <Portal>
                      <Box
                        ref={pendingJobMenuRef}
                        position="fixed"
                        top={`${pendingJobMenuPos.top}px`}
                        left={`${pendingJobMenuPos.left}px`}
                        bg="white"
                        border="1px solid #E2E8F0"
                        borderRadius="8px"
                        boxShadow="0 4px 12px rgba(0,0,0,0.1)"
                        zIndex={9999}
                        minW="140px"
                        py={1}
                      >
                        <Box
                          px={3}
                          py={2}
                          cursor="pointer"
                          _hover={{ bg: '#F0F4FF' }}
                          onClick={(e: React.MouseEvent) => {
                            e.stopPropagation();
                            setPendingJobMenuKey(null);
                            setPendingJobMenuPos(null);
                            job.onStartJob(e);
                          }}
                        >
                          <Text fontSize="13px" color="#1447E6">Start job</Text>
                        </Box>
                      </Box>
                    </Portal>
                  )}
                </Box>
              );
            })}
          </Box>
        ) : showPausedList && filteredPaused.length === 0 ? (
          <Box py={8}>
            <Text color="#4A5565" textAlign="center">
              {pausedProjects.length === 0
                ? 'No pending pause requests.'
                : 'No pause requests match your search.'}
            </Text>
          </Box>
        ) : showPausedList ? (
          <Box mt={2} px={2}>
            {filteredPaused.map((project) => (
              <PausedProjectCard
                key={project._id}
                project={project}
                onApprove={() => onApprovePause?.(project._id)}
                onReject={(reason) => onRejectPause?.(project._id, reason)}
                isApproving={actingPauseProjectId === project._id && isPauseApprovePending}
                isRejecting={actingPauseProjectId === project._id && isPauseRejectPending}
                workstations={workstations}
              />
            ))}
          </Box>
        ) : showPendingDesignsList ? (
          isLoadingDesignReviews ? (
            <Flex py={8} justifyContent="center" alignItems="center">
              <Spinner size="lg" />
              <Text ml={3} color="#4A5565">
                Loading...
              </Text>
            </Flex>
          ) : pendingDesignReviews.length === 0 ? (
            <Box py={8} px={4}>
              <Text color="#4A5565" textAlign="center">
                No pending design reviews.
              </Text>
            </Box>
          ) : (
            <Box mt={2} px={2}>
              {pendingDesignReviews.map((review) => {
                const designProjectId = getDesignProjectId(review);
                const reviewRowId = getDesignReviewRowId(review);
                return (
                  <PendingDesignCard
                    key={reviewRowId}
                    review={review}
                    onApprove={() => onApproveDesign?.(review)}
                    onReject={(reason) => onRejectDesign?.(review, reason)}
                    isApproving={actingDesignReviewId === reviewRowId}
                    isRejecting={actingDesignReviewId === reviewRowId}
                    showMarkDesignComplete={showMarkDesignComplete}
                    onMarkDesignComplete={
                      onMarkDesignComplete
                        ? () => onMarkDesignComplete(review)
                        : undefined
                    }
                    isMarkingDesignComplete={
                      !!designProjectId &&
                      actingMarkDesignCompleteProjectId === designProjectId
                    }
                  />
                );
              })}
            </Box>
          )
        ) : null}
      </Box>
    </Box>
  );
};
