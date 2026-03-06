import { useState, useEffect } from 'react';
import { Box, Flex, Image, Text } from '@chakra-ui/react';
import { Meta4ERPInputField } from '../ui/Meta4ERPInputField';
import { Meta4ERPButton } from '../ui/Meta4ERPButton';
import { Meta4ERPSelect } from '../ui/Meta4ERPSelect';
import cautionIcon from '../../assets/icons/caution-icon.svg';
import { useAuthStore } from '../../store/authStore';
import { submitDesignReview } from '../../api/designReviews';
import { fetchProjectById } from '../../api/projects';
import type { ProjectApiResponse } from '../../api/projects';

export interface SubmitDesignProjectOption {
  id: string;
  name: string;
}

interface SubmitDesignPopupProps {
  onClose: () => void;
  /** Current workstation (station) ID – required for API */
  stationId: string;
  /** When opening from a row, the project is already selected */
  projectId?: string;
  /** When opening from header, list of projects to choose from (e.g. In Progress at this station) */
  projectOptions?: SubmitDesignProjectOption[];
  /** Called after successful submit (e.g. to refetch or show toast) */
  onSuccess?: () => void;
}

export const SubmitDesign = ({
  onClose,
  stationId,
  projectId: initialProjectId,
  projectOptions = [],
  onSuccess,
}: SubmitDesignPopupProps) => {
  const token = useAuthStore((s) => s.token);
  const [designLink, setDesignLink] = useState('');
  const [comment, setComment] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<
    string | undefined
  >(initialProjectId);
  const [selectedToStationId, setSelectedToStationId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [project, setProject] = useState<ProjectApiResponse | null>(null);
  const [projectLoading, setProjectLoading] = useState(false);

  const showProjectDropdown = !initialProjectId && projectOptions.length > 0;
  const effectiveProjectId = initialProjectId ?? selectedProjectId;

  // Fetch project when we have a selected project so we can show "Send to" stations
  useEffect(() => {
    if (!effectiveProjectId || !token) {
      setProject(null);
      setSelectedToStationId('');
      return;
    }
    let cancelled = false;
    setProjectLoading(true);
    setProject(null);
    setSelectedToStationId('');
    fetchProjectById(effectiveProjectId, token)
      .then((res) => {
        if (cancelled) return;
        const p = res.project ?? (res as { data?: ProjectApiResponse }).data;
        setProject(p ?? null);
      })
      .catch(() => {
        if (!cancelled) setProject(null);
      })
      .finally(() => {
        if (!cancelled) setProjectLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveProjectId, token]);

  // Build "Send to" options: project stations excluding current station
  const sendToOptions = (() => {
    if (!project?.stations?.length || !stationId) return [];
    return project.stations
      .map((s) => {
        const st = s.station;
        const id = typeof st === 'string' ? st : st?._id;
        const name = typeof st === 'string' ? st : (st as { name?: string })?.name ?? id;
        return { value: id, label: name ?? id };
      })
      .filter((o) => o.value && o.value !== stationId);
  })();

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleSubmit = async () => {
    const link = designLink.trim();
    if (!link) {
      setError('Please enter a design link.');
      return;
    }
    if (!effectiveProjectId) {
      setError('Please select a project.');
      return;
    }
    if (!selectedToStationId) {
      setError('Please select a station to send the design to.');
      return;
    }
    if (!token) {
      setError('You must be logged in to submit a design.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      await submitDesignReview(
        {
          projectId: effectiveProjectId,
          stationId,
          link,
          comment: comment.trim() || undefined,
          toStationId: selectedToStationId,
        },
        token
      );
      onSuccess?.();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to submit design.');
    } finally {
      setLoading(false);
    }
  };

  const selectOptions = projectOptions.map((p) => ({
    label: p.name,
    value: p.id,
  }));

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      right={0}
      bottom={0}
      bg="rgba(0, 0, 0, 0.5)"
      zIndex={1000}
      display="flex"
      justifyContent="center"
      alignItems={{ base: 'flex-end', sm: 'center' }}
      onClick={handleBackdropClick}
    >
      <Box
        bg="white"
        color="#111723"
        w={{ base: '100%', sm: '420px' }}
        maxW={{ base: '100%', sm: '420px' }}
        maxH={{ base: '90vh', sm: '85vh' }}
        overflowY="auto"
        border="1px solid #D1D5DC"
        borderRadius={{ base: '16px 16px 0 0', sm: '16px' }}
        position="relative"
        onClick={(e) => e.stopPropagation()}
        p={5}
      >
        <Text fontSize="18px" fontWeight={600} mb={1}>
          Submit Design
        </Text>
        <Text fontSize="14px" color="#4A5565" mb={4}>
          Enter the design link, choose where to send it after approval, and add an optional comment.
        </Text>

        {showProjectDropdown && (
          <Box mb={4}>
            <Text fontSize="13px" fontWeight={500} color="#111723" mb={2}>
              Project
            </Text>
            <Meta4ERPSelect
              placeholder="Select project"
              options={selectOptions}
              value={selectedProjectId}
              onChange={(v) =>
                setSelectedProjectId(typeof v === 'string' ? v : v?.[0])
              }
            />
          </Box>
        )}

        {effectiveProjectId && (
          <Box mb={4}>
            <Text fontSize="13px" fontWeight={500} color="#111723" mb={2}>
              Send to <Text as="span" color="red.500">*</Text>
            </Text>
            <Meta4ERPSelect
              placeholder={
                projectLoading
                  ? 'Loading stations…'
                  : sendToOptions.length === 0
                    ? 'No other stations in project'
                    : 'Select station to send design to'
              }
              options={sendToOptions}
              value={selectedToStationId}
              onChange={(v) =>
                setSelectedToStationId(typeof v === 'string' ? v : v?.[0] ?? '')
              }
              isDisabled={projectLoading || sendToOptions.length === 0}
            />
          </Box>
        )}

        <Box mb={4}>
          <Text fontSize="13px" fontWeight={500} color="#111723" mb={2}>
            Design link
          </Text>
          <Meta4ERPInputField
            placeholder="Enter link to design here"
            value={designLink}
            onChange={(e) => setDesignLink(e.target.value)}
          />
        </Box>

        <Box mb={4}>
          <Text fontSize="13px" fontWeight={500} color="#111723" mb={2}>
            Comment (optional)
          </Text>
          <Meta4ERPInputField
            placeholder="Add a comment for the reviewer"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </Box>

        {error && (
          <Text fontSize="13px" color="red.500" mb={3}>
            {error}
          </Text>
        )}

        <Flex
          alignItems="center"
          gap={2}
          mb={6}
          p={3}
          bg="orange.50"
          borderRadius="8px"
          borderWidth="1px"
          borderColor="orange.200"
        >
          <Image src={cautionIcon} alt="Caution" w={4} h={4} flexShrink={0} />
          <Text fontSize="13px" color="orange.800">
            This action cannot be undone.
          </Text>
        </Flex>

        <Flex gap={3}>
          <Meta4ERPButton
            variant="outline"
            flex={1}
            bg="#FFFFFF"
            color="#111723"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </Meta4ERPButton>
          <Meta4ERPButton
            flex={1}
            onClick={handleSubmit}
            loading={loading}
            disabled={loading || (!!effectiveProjectId && sendToOptions.length === 0)}
          >
            {loading ? 'Submitting…' : 'Submit for approval'}
          </Meta4ERPButton>
        </Flex>
      </Box>
    </Box>
  );
};
