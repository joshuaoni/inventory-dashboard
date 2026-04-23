import { useState, useRef, useEffect } from 'react';
import { Box, Button, Flex, Portal, Spinner, Text, Textarea, Link } from '@chakra-ui/react';
import { Meta4ERPTable, type TableColumn, type TableAction } from './ui/Meta4ERPTable';
import { Meta4ERPSelect } from './ui/Meta4ERPSelect';
import { Meta4ERPButton } from './ui/Meta4ERPButton';
import {
  getDesignReviewRowId,
  type DesignReviewApiResponse,
} from '../api/designReviews';

const ThreeDotsIcon = () => (
  <Box
    as="svg"
    width="20px"
    height="20px"
    fill="none"
    cursor="pointer"
    display="flex"
    alignItems="center"
    justifyContent="center"
    _hover={{ opacity: 0.7 }}
  >
    <circle cx="12" cy="5" r="2" fill="#4A5565" />
    <circle cx="12" cy="12" r="2" fill="#4A5565" />
    <circle cx="12" cy="19" r="2" fill="#4A5565" />
  </Box>
);

export type PendingDesignsWorkstationOption = {
  id: string;
  name: string;
  /** Used to limit Accept design review to design stations only. */
  category?: string;
};

interface PendingDesignsTableProps {
  reviews: DesignReviewApiResponse[];
  isLoading?: boolean;
  onApprove: (review: DesignReviewApiResponse, toStationId?: string, reassignToUserId?: string) => void;
  onReject: (review: DesignReviewApiResponse, reason?: string, reassignToUserId?: string) => void;
  actingReviewId: string | null;
  workstations: PendingDesignsWorkstationOption[];
  /** Staff list for optional "Reassign to" (id, name, workstationIds for filtering by station). */
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
  /** Admin only: PATCH mark-design-complete for the review's project. */
  showMarkDesignComplete?: boolean;
  onMarkDesignComplete?: (review: DesignReviewApiResponse) => void;
  /** Project id while mark-design-complete request is in flight (disables that action for matching rows). */
  actingMarkCompleteProjectId?: string | null;
}

function getProjectName(r: DesignReviewApiResponse): string {
  const p = r.project;
  if (typeof p === 'object' && p?.projectName) return p.projectName;
  if (typeof p === 'object' && p?.projectCode) return p.projectCode;
  return typeof p === 'string' ? p : '—';
}

function getProjectId(r: DesignReviewApiResponse): string | undefined {
  const p = r.project;
  if (!p) return undefined;
  if (typeof p === 'string') return p;
  return p.id ?? p._id;
}

function getStationName(station: DesignReviewApiResponse['station'] | undefined): string {
  if (!station) return '—';
  if (typeof station === 'object') {
    const s = station as { name?: string; _id?: string; id?: string };
    if (s?.name) return s.name;
    if (s?.id) return s.id;
    if (s?._id) return s._id;
    return '—';
  }
  return typeof station === 'string' ? station : '—';
}

/** Returns the set of station IDs assigned to the review's project, or null if unknown. */
function getProjectStationIds(review: DesignReviewApiResponse): Set<string> | null {
  const p = review.project;
  if (!p || typeof p === 'string') return null;
  if (!Array.isArray(p.stations) || p.stations.length === 0) return null;
  const ids = new Set<string>();
  for (const entry of p.stations) {
    const s = entry.station;
    if (!s) continue;
    if (typeof s === 'string') ids.add(s);
    else if (typeof s === 'object' && (s.id || s._id))
      ids.add((s.id ?? s._id) as string);
  }
  return ids.size > 0 ? ids : null;
}

function getStationId(station: DesignReviewApiResponse['station'] | DesignReviewApiResponse['requestedToStation'] | undefined): string | undefined {
  if (!station) return undefined;
  if (typeof station === 'string') return station;
  const s = station as { _id?: string; id?: string };
  return s?.id ?? s?._id;
}

function getSubmittedByName(r: DesignReviewApiResponse): string {
  const u = r.submittedBy;
  if (!u || typeof u === 'string') return '—';
  const parts = [u.firstName, u.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : u.email ?? '—';
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const RejectReasonModal = ({
  projectName,
  personnels = [],
  onClose,
  onConfirm,
}: {
  projectName: string;
  personnels?: { id: string; name: string }[];
  onClose: () => void;
  onConfirm: (reason?: string, reassignToUserId?: string) => void;
}) => {
  const [reason, setReason] = useState('');
  const [reassignToUserId, setReassignToUserId] = useState('');

  const staffOptions = personnels.map((p) => ({ label: p.name, value: p.id }));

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
        p={4}
        overflowY="auto"
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW={{ base: 'calc(100vw - 32px)', sm: '420px' }}
          w="100%"
          maxH="90vh"
          overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          my="auto"
        >
          <Text fontSize="16px" fontWeight={600} color="#111723" mb={1}>
            Reject design review
          </Text>
          <Text fontSize="13px" color="#4A5565" mb={4}>
            Reject the design for <strong>{projectName}</strong>.
          </Text>

          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Comment (optional)
          </Text>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why is this design being rejected?"
            fontSize="13px"
            borderColor="#E2E8F0"
            color="#111723"
            _focus={{ borderColor: '#3182CE' }}
            rows={3}
            mb={3}
          />

          {staffOptions.length > 0 && (
            <>
              <Text fontSize="13px" fontWeight={500} color="#111723" mb={2}>
                Reassign to (optional)
              </Text>
              <Box mb={4}>
                <Meta4ERPSelect
                  placeholder="Select person"
                  options={[{ label: '— No reassignment —', value: '' }, ...staffOptions]}
                  value={reassignToUserId}
                  onChange={(v) => setReassignToUserId(typeof v === 'string' ? v : v?.[0] ?? '')}
                  zIndex={10001}
                />
              </Box>
            </>
          )}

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
                onConfirm(reason || undefined, reassignToUserId.trim() || undefined);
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

/** Accept design review: show link, send-to station, optional reassign to staff (filtered by that station), then confirm. */
function isDesignWorkstationCategory(category?: string): boolean {
  return !!category && category.toLowerCase().includes('design');
}

const AcceptDesignModal = ({
  review,
  workstations,
  personnels = [],
  onClose,
  onAccept,
  isSubmitting,
  showMarkDesignComplete,
  onMarkDesignComplete,
  isMarkingComplete,
}: {
  review: DesignReviewApiResponse;
  workstations: PendingDesignsWorkstationOption[];
  personnels?: { id: string; name: string; workstationIds?: string[] }[];
  onClose: () => void;
  onAccept: (toStationId: string, reassignToUserId?: string) => void;
  isSubmitting: boolean;
  showMarkDesignComplete?: boolean;
  onMarkDesignComplete?: () => void;
  isMarkingComplete?: boolean;
}) => {
  const designWorkstations = workstations.filter((ws) =>
    isDesignWorkstationCategory(ws.category)
  );
  const defaultId = getStationId(review.requestedToStation);
  const defaultInDesignList =
    defaultId && designWorkstations.some((ws) => ws.id === defaultId);
  const [selectedToStationId, setSelectedToStationId] = useState(
    defaultInDesignList ? defaultId! : ''
  );
  const [reassignToUserId, setReassignToUserId] = useState('');

  const stationOptions = designWorkstations.map((ws) => ({
    label: ws.name,
    value: ws.id,
  }));
  // Filter staff by the selected "Send to station" so we only need one workstation dropdown
  const staffInSelectedStation = selectedToStationId
    ? personnels.filter((p) => p.workstationIds?.includes(selectedToStationId))
    : [];
  const staffOptions = staffInSelectedStation.map((p) => ({ label: p.name, value: p.id }));
  const showReassignStaff =
    selectedToStationId && personnels.length > 0;
  const canAccept = selectedToStationId.trim() !== '';
  const reviewProjectId = getProjectId(review);
  const canMarkDesignComplete = !!reviewProjectId;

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
        p={4}
        overflowY="auto"
        onClick={onClose}
      >
        <Box
          bg="white"
          borderRadius="12px"
          p={6}
          maxW={{ base: 'calc(100vw - 32px)', sm: '440px' }}
          w="100%"
          maxH="90vh"
          overflowY="auto"
          boxShadow="0 8px 30px rgba(0,0,0,0.15)"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
          my="auto"
        >
          <Text fontSize="18px" fontWeight={600} color="#111723" mb={1}>
            Accept design review
          </Text>
          <Text fontSize="14px" color="#4A5565" mb={4}>
            Review the design and choose a design workstation to send to. Click Accept to approve and create the transfer.
          </Text>

          <Text fontSize="13px" fontWeight={500} color="#111723" mb={1}>
            Design link
          </Text>
          <Link
            href={review.link}
            target="_blank"
            rel="noopener noreferrer"
            fontSize="14px"
            color="#1447E6"
            _hover={{ textDecoration: 'underline' }}
            display="block"
            mb={4}
          >
            {review.link}
          </Link>

          <Text fontSize="13px" fontWeight={500} color="#111723" mb={2}>
            Send to design station <Text as="span" color="red.500">*</Text>
          </Text>
          {designWorkstations.length === 0 ? (
            <Text fontSize="13px" color="#B45309" mb={4}>
              No design workstations are configured. Add a station whose category includes &quot;design&quot;
              to approve reviews here.
            </Text>
          ) : (
          <Box mb={4}>
            <Meta4ERPSelect
              placeholder="Select design station"
              options={stationOptions}
              value={selectedToStationId}
              onChange={(v) => {
                const id = typeof v === 'string' ? v : v?.[0] ?? '';
                setSelectedToStationId(id);
                setReassignToUserId('');
              }}
              zIndex={10001}
            />
          </Box>
          )}

          {showReassignStaff && (
            <>
              <Text fontSize="13px" fontWeight={500} color="#111723" mb={2}>
                Reassign to staff (optional)
              </Text>
              <Box mb={4}>
                <Meta4ERPSelect
                  placeholder={
                    staffOptions.length === 0
                      ? 'No staff at this station'
                      : 'Select staff'
                  }
                  options={[{ label: '— No reassignment —', value: '' }, ...staffOptions]}
                  value={reassignToUserId}
                  onChange={(v) => setReassignToUserId(typeof v === 'string' ? v : v?.[0] ?? '')}
                  zIndex={10001}
                />
              </Box>
            </>
          )}

          <Flex gap={2} justifyContent="flex-end" flexWrap="wrap">
            <Meta4ERPButton variant="outline" onClick={onClose} disabled={isSubmitting || isMarkingComplete}>
              Cancel
            </Meta4ERPButton>
            <Meta4ERPButton
              onClick={() => onAccept(selectedToStationId, reassignToUserId.trim() || undefined)}
              loading={isSubmitting}
              disabled={
                !canAccept || isSubmitting || designWorkstations.length === 0 || isMarkingComplete
              }
            >
              Accept
            </Meta4ERPButton>
          </Flex>

          {showMarkDesignComplete && onMarkDesignComplete && (
            <Box mt={5} pt={5} borderTopWidth="1px" borderColor="#E2E8F0">
              <Text fontSize="13px" color="#4A5565" mb={3}>
                Or mark the whole design phase complete for this project (all design stations must already have accepted reviews).
              </Text>
              {!canMarkDesignComplete && (
                <Text fontSize="12px" color="#B45309" mb={2}>
                  Project id is missing from this review; use the row menu instead if available.
                </Text>
              )}
              <Meta4ERPButton
                variant="outline"
                onClick={() => {
                  onMarkDesignComplete();
                  onClose();
                }}
                loading={!!isMarkingComplete}
                disabled={!canMarkDesignComplete || isSubmitting || !!isMarkingComplete}
              >
                Complete design process
              </Meta4ERPButton>
            </Box>
          )}
        </Box>
      </Box>
    </Portal>
  );
};

export function PendingDesignsTable({
  reviews,
  isLoading,
  onApprove,
  onReject,
  actingReviewId,
  workstations,
  personnels = [],
  showMarkDesignComplete = false,
  onMarkDesignComplete,
  actingMarkCompleteProjectId = null,
}: PendingDesignsTableProps) {
  const [rejectTarget, setRejectTarget] = useState<DesignReviewApiResponse | null>(null);
  const [acceptTarget, setAcceptTarget] = useState<DesignReviewApiResponse | null>(null);
  const [menuOpenForId, setMenuOpenForId] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRefMap = useRef<Record<string, HTMLDivElement | null>>({});
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpenForId) return;
    const handleClick = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRefMap.current[menuOpenForId] &&
        !triggerRefMap.current[menuOpenForId]!.contains(e.target as Node)
      ) {
        setMenuOpenForId(null);
        setMenuPos(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpenForId]);

  if (isLoading) {
    return (
      <Box borderWidth="1px" borderRadius="12px" p={6}>
        <Flex alignItems="center" justifyContent="center" gap={3}>
          <Spinner size="sm" />
          <Text fontSize="14px" color="#4A5565">
            Loading pending designs...
          </Text>
        </Flex>
      </Box>
    );
  }

  const columns: TableColumn<DesignReviewApiResponse>[] = [
    {
      key: 'project',
      label: 'Project',
      render: (item) => (
        <Text fontSize="14px" fontWeight={500} color="#111723">
          {getProjectName(item)}
        </Text>
      ),
    },
    {
      key: 'station',
      label: 'Station',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {getStationName(item.station)}
        </Text>
      ),
    },
    {
      key: 'submittedBy',
      label: 'Submitted by',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {getSubmittedByName(item)}
        </Text>
      ),
    },
    {
      key: 'requestedToStation',
      label: 'Send to',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {getStationName(item.requestedToStation)}
        </Text>
      ),
    },
    {
      key: 'link',
      label: 'Design link',
      render: (item) => (
        <Link
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          fontSize="14px"
          color="#1447E6"
          _hover={{ textDecoration: 'underline' }}
          maxW="180px"
          title={item.link}
          overflow="hidden"
          textOverflow="ellipsis"
          whiteSpace="nowrap"
          display="block"
        >
          {item.link}
        </Link>
      ),
    },
    {
      key: 'submittedAt',
      label: 'Submitted',
      render: (item) => (
        <Text fontSize="14px" color="#4A5565">
          {formatDate(item.submittedAt)}
        </Text>
      ),
    },
  ];

  const actions: TableAction<DesignReviewApiResponse>[] = [
    {
      render: (item) => {
        const id = getDesignReviewRowId(item);
        const isActing = actingReviewId === id;
        const projectId = getProjectId(item);
        const isMarkingComplete =
          !!projectId && actingMarkCompleteProjectId === projectId;
        const open = menuOpenForId === id;

        const toggle = (e: React.MouseEvent) => {
          e.stopPropagation();
          if (isActing) return;
          if (!open && triggerRefMap.current[id]) {
            const rect = triggerRefMap.current[id]!.getBoundingClientRect();
            setMenuPos({ top: rect.bottom + 4, left: rect.left });
          }
          setMenuOpenForId(open ? null : id);
        };

        return (
          <Box position="relative" display="inline-block">
            <Box
              ref={(el: HTMLDivElement | null) => {
                triggerRefMap.current[id] = el;
              }}
              onClick={toggle}
              display="inline-block"
              opacity={isActing ? 0.5 : 1}
              cursor={isActing ? 'default' : 'pointer'}
            >
              <ThreeDotsIcon />
            </Box>
            {open && menuPos && (
              <Portal>
                <Box
                  ref={menuRef}
                  position="fixed"
                  top={`${menuPos.top}px`}
                  left={`${menuPos.left}px`}
                  bg="white"
                  border="1px solid #E2E8F0"
                  borderRadius="8px"
                  boxShadow="0 4px 12px rgba(0,0,0,0.1)"
                  zIndex={9999}
                  minW="120px"
                  py={1}
                >
                  <Box
                    px={3}
                    py={2}
                    cursor="pointer"
                    _hover={{ bg: '#F0FDF4' }}
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation();
                      setMenuOpenForId(null);
                      setMenuPos(null);
                      setAcceptTarget(item);
                    }}
                  >
                    <Text fontSize="13px" color="#059669">
                      Accept
                    </Text>
                  </Box>
                  <Box
                    px={3}
                    py={2}
                    cursor="pointer"
                    _hover={{ bg: '#FEF2F2' }}
                    onClick={(e: React.MouseEvent) => {
                      e.stopPropagation();
                      setMenuOpenForId(null);
                      setMenuPos(null);
                      setRejectTarget(item);
                    }}
                  >
                    <Text fontSize="13px" color="#E07070">
                      Reject
                    </Text>
                  </Box>
                  {showMarkDesignComplete && onMarkDesignComplete && (
                    <Box
                      px={3}
                      py={2}
                      cursor={
                        isMarkingComplete || !projectId ? 'default' : 'pointer'
                      }
                      opacity={isMarkingComplete || !projectId ? 0.55 : 1}
                      _hover={
                        isMarkingComplete || !projectId
                          ? undefined
                          : { bg: '#EFF6FF' }
                      }
                      title={!projectId ? 'Project id missing for this review' : undefined}
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        if (isMarkingComplete || !projectId) return;
                        setMenuOpenForId(null);
                        setMenuPos(null);
                        onMarkDesignComplete(item);
                      }}
                    >
                      <Text fontSize="13px" color="#1447E6">
                        {isMarkingComplete ? 'Completing…' : 'Complete design process'}
                      </Text>
                    </Box>
                  )}
                </Box>
              </Portal>
            )}
          </Box>
        );
      },
      onClick: () => {},
    },
  ];

  return (
    <>
      <Box borderWidth="1px" borderRadius="12px" overflow="hidden">
        <Meta4ERPTable<DesignReviewApiResponse>
          data={reviews}
          columns={columns}
          actions={actions}
          showCheckboxes={false}
          idKey="_id"
        />
        {reviews.length === 0 && (
          <Box py={4}>
            <Text fontSize="14px" color="#4A5565" textAlign="center">
              No pending design reviews.
            </Text>
          </Box>
        )}
      </Box>

      {rejectTarget && (() => {
        const stationId = getStationId(rejectTarget.station);
        // Only show personnel who belong to the review's workstation
        const stationPersonnels = stationId
          ? personnels.filter((p) => p.workstationIds?.includes(stationId) ?? false)
          : personnels;
        return (
          <RejectReasonModal
            projectName={getProjectName(rejectTarget)}
            personnels={stationPersonnels}
            onClose={() => setRejectTarget(null)}
            onConfirm={(reason, reassignToUserId) =>
              onReject(rejectTarget, reason, reassignToUserId)
            }
          />
        );
      })()}

      {acceptTarget && (() => {
        const projectStationIds = getProjectStationIds(acceptTarget);
        const filteredWorkstations = projectStationIds
          ? workstations.filter((ws) => projectStationIds.has(ws.id))
          : workstations;
        return (
          <AcceptDesignModal
            key={getDesignReviewRowId(acceptTarget)}
            review={acceptTarget}
            workstations={filteredWorkstations}
            personnels={personnels}
            onClose={() => setAcceptTarget(null)}
            onAccept={(toStationId, reassignToUserId) => {
              onApprove(acceptTarget, toStationId, reassignToUserId);
              setAcceptTarget(null);
            }}
            isSubmitting={!!actingReviewId}
            showMarkDesignComplete={showMarkDesignComplete}
            onMarkDesignComplete={
              showMarkDesignComplete && onMarkDesignComplete
                ? () => onMarkDesignComplete(acceptTarget)
                : undefined
            }
            isMarkingComplete={
              !!getProjectId(acceptTarget) &&
              actingMarkCompleteProjectId === getProjectId(acceptTarget)
            }
          />
        );
      })()}
    </>
  );
}
