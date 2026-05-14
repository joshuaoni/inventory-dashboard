import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Flex, Text, Link, Portal } from '@chakra-ui/react';
import { Eye, CheckCircle, XCircle } from 'lucide-react';
import { TableActionMenu } from '../ui/TableActionMenu';
import { ApproveWithStationModal } from '../Approvals/ApproveWithStationModal';
import { RejectReasonModal } from '../Approvals/RejectReasonModal';
import { formatDate } from '../../utils/formatDate';
import { getDesignReviewRowId, type DesignReviewApiResponse } from '../../api/designReviews';
import expandIcon from '../../assets/icons/expand-icon.svg';
import arrowExpandIcon from '../../assets/icons/arrow-expand-01.svg';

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
  if (typeof station === 'object' && (station as { name?: string }).name)
    return (station as { name: string }).name;
  return typeof station === 'string' ? station : '—';
}

function getDesignStationId(station: DesignReviewApiResponse['station'] | undefined): string | undefined {
  if (!station) return undefined;
  if (typeof station === 'string') return station;
  return (station as { id?: string; _id?: string }).id ?? (station as { id?: string; _id?: string })._id;
}

function getDesignSubmittedByName(r: DesignReviewApiResponse): string {
  const u = r.submittedBy;
  if (!u || typeof u === 'string') return '—';
  const parts = [u.firstName, u.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : u.email ?? '—';
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Text fontSize="14px" color="#4A5565">
      <Box as="span" fontWeight={500} color="#111723">{label}:</Box>{' '}{children}
    </Text>
  );
}

interface PendingDesignCardProps {
  review: DesignReviewApiResponse;
  onApprove: (toStationId: string, reassignToUserId?: string) => void;
  onReject: (reason?: string) => void;
  workstations: { id: string; name: string; category?: string }[];
  personnels: { id: string; name: string; workstationIds?: string[] }[];
  isActing?: boolean;
}

export function PendingDesignCard({ review, onApprove, onReject, workstations, personnels, isActing }: PendingDesignCardProps) {
  const navigate = useNavigate();
  const [showApprove, setShowApprove] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [expandedComment, setExpandedComment] = useState(false);
  const projName = getDesignProjectName(review);
  const projectId = getDesignProjectId(review);

  const prevIsActing = useRef(false);
  useEffect(() => {
    if (prevIsActing.current && !isActing) {
      setShowApprove(false);
      setShowReject(false);
    }
    prevIsActing.current = isActing ?? false;
  }, [isActing]);

  return (
    <>
      <Box border="1px solid #E4E7EC" borderRadius="xl" p={4} boxShadow="sm" mb={3}>
        <Flex justify="space-between" align="flex-start" mb={3} gap={2}>
          <Text fontSize="16px" fontWeight={600} color="#111723" flex={1}>{projName}</Text>
          <TableActionMenu items={[
            { icon: <Eye size={18} />, label: 'View', iconColor: '#4A5565', onClick: () => { if (projectId) navigate(`/projects/${projectId}`); } },
            { icon: <CheckCircle size={16} />, label: 'Approve Request', iconColor: '#4A5565', onClick: () => setShowApprove(true) },
            { icon: <XCircle size={16} />, label: 'Reject Request', iconColor: '#E07070', onClick: () => setShowReject(true) },
          ]} />
        </Flex>
        <Flex direction="column" gap={1.5}>
          <Field label="Workstation">{getDesignStationName(review.station)}</Field>
          <Field label="Submitted By">{getDesignSubmittedByName(review)}</Field>
          {review.submittedAt && <Field label="Date Submitted">{formatDate(review.submittedAt)}</Field>}
          {review.link && (
            <Text fontSize="14px" color="#4A5565">
              <Box as="span" fontWeight={500} color="#111723">Design Link:</Box>{' '}
              <Link href={review.link} target="_blank" rel="noopener noreferrer" color="#1447E6" _hover={{ textDecoration: 'underline' }}>
                Click here
              </Link>
            </Text>
          )}
          {review.comment && (
            <Flex align="center" gap={1}>
              <Text fontSize="14px" color="#4A5565" lineClamp={1} flex={1}>
                <Box as="span" fontWeight={500} color="#111723">Comments:</Box>{' '}{review.comment}
              </Text>
              <button
                type="button"
                aria-label="View full comment"
                style={{ flexShrink: 0, padding: 4, lineHeight: 0, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
                onClick={(e) => { e.stopPropagation(); setExpandedComment(true); }}
              >
                <img src={expandIcon} alt="" width={16} height={16} style={{ display: 'block' }} />
              </button>
            </Flex>
          )}
        </Flex>
      </Box>
      {showApprove && (() => {
        const currentStationId = getDesignStationId(review.station);
        const requestedStationId = (() => {
          const r = review.requestedToStation;
          if (!r) return undefined;
          if (typeof r === 'string') return r;
          return (r as { id?: string; _id?: string }).id ?? (r as { id?: string; _id?: string })._id;
        })();
        const projectStations = typeof review.project === 'object' ? (review.project.stations ?? []) : [];
        const filteredWorkstations = (() => {
          const ids = projectStations
            .map((s) => s.stationId ?? (typeof s.station === 'string' ? s.station : (s.station?.id ?? s.station?._id)))
            .filter((id): id is string => !!id && id !== currentStationId);
          return ids.length > 0
            ? workstations.filter((ws) => ids.includes(ws.id))
            : workstations.filter((ws) => ws.category?.toLowerCase().includes('design'));
        })();
        return (
          <ApproveWithStationModal
            title="Accept design review"
            subtitle="Review the design and choose a design workstation to send to. Click Accept to approve and create the transfer."
            designLink={review.link}
            projectName={projName}
            workstations={filteredWorkstations}
            personnels={personnels}
            defaultStationId={requestedStationId}
            isSubmitting={isActing}
            onClose={() => setShowApprove(false)}
            onAccept={(toStationId, reassignToUserId) => onApprove(toStationId, reassignToUserId)}
          />
        );
      })()}
      {showReject && (
        <RejectReasonModal
          projectName={projName}
          workstationId={getDesignStationId(review.station)}
          personnels={personnels}
          isSubmitting={isActing}
          onClose={() => setShowReject(false)}
          onConfirm={(reason) => onReject(reason)}
        />
      )}
      {expandedComment && review.comment && (
        <Portal>
          <Box
            position="fixed" top={0} left={0} right={0} bottom={0}
            bg="rgba(0,0,0,0.35)" zIndex={10000}
            display="flex" alignItems="center" justifyContent="center" p={4}
            onClick={() => setExpandedComment(false)}
          >
            <Box
              bg="white" borderRadius="12px" p={6}
              maxW="calc(100vw - 32px)" w="100%"
              maxH="min(70vh, 480px)" display="flex" flexDirection="column"
              boxShadow="0 8px 30px rgba(0,0,0,0.15)"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
            >
              <Flex align="center" gap={3} mb={4}>
                <Text fontSize="14px" color="#4A5565" whiteSpace="pre-wrap" flex={1}>{review.comment}</Text>
                <button
                  type="button"
                  aria-label="Close"
                  style={{ flexShrink: 0, padding: 4, lineHeight: 0, borderRadius: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
                  onClick={() => setExpandedComment(false)}
                >
                  <img src={arrowExpandIcon} alt="Close" width={20} height={20} style={{ display: 'block' }} />
                </button>
              </Flex>
            </Box>
          </Box>
        </Portal>
      )}
    </>
  );
}

export { getDesignStationName, getDesignReviewRowId };
