import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Text, Flex, Grid } from '@chakra-ui/react';
import { BreadCrumb } from '../components/ui/Breadcrumb';
import { FlowBox, type FlowStep } from '../components/ProjectFlow/FlowBox';
import { fetchAllProjects, type ProjectApiResponse } from '../api/projects';
import { fetchTransfersByProject, type TransferApiResponse } from '../api/transfers';
import { useAuthStore } from '../store/authStore';
import { Meta4Loader } from '../components/ui/Meta4Loader';

const BOXES_PER_ROW = 4;

export const ProjectFlowPage = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const currentUserProfile = useAuthStore((s) => s.currentUserProfile);

  const [project, setProject] = useState<ProjectApiResponse | null>(null);
  const [transfers, setTransfers] = useState<TransferApiResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check authorization: only admins/managers
  const isAdminOrManager =
    currentUserProfile?.role === 'ADMIN' || currentUserProfile?.role === 'MANAGER';

  useEffect(() => {
    if (!isAdminOrManager) {
      navigate('/projects');
      return;
    }

    if (!projectId || !token) return;

    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // Fetch project
        const projectsResponse = await fetchAllProjects(token);
        const foundProject = projectsResponse.projects?.find((p) => p._id === projectId);
        if (!foundProject) {
          throw new Error('Project not found');
        }
        setProject(foundProject);

        // Fetch transfers for this project (chronological order)
        const transfersResponse = await fetchTransfersByProject(projectId, token);
        // Sort by createdAt ascending (oldest first)
        const sortedTransfers = (transfersResponse.transfers || []).sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        setTransfers(sortedTransfers);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load project flow');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [projectId, token, isAdminOrManager, navigate]);

  // Build flow steps from project starting station + transfers (full history, no deduplication)
  const flowSteps = useMemo<FlowStep[]>(() => {
    if (!project) return [];

    // Helper to extract name from createdBy
    const getTransferredByName = (createdBy: unknown): string | undefined => {
      if (!createdBy) return undefined;
      if (typeof createdBy === 'string') return undefined; // Just an ID, no name
      const user = createdBy as { firstName?: string; lastName?: string };
      if (user.firstName || user.lastName) {
        return `${user.firstName || ''} ${user.lastName || ''}`.trim();
      }
      return undefined;
    };

    const steps: FlowStep[] = [];

    // Step 1: Starting station (from project.stations[0] when created)
    const startingStation = project.stations?.[0];
    if (startingStation) {
      const stationId =
        typeof startingStation.station === 'string'
          ? startingStation.station
          : startingStation.station._id;
      const stationName =
        typeof startingStation.station === 'string'
          ? 'Starting Station'
          : startingStation.station.name;

      steps.push({
        stationId,
        stationName,
        isCurrent: transfers.length === 0,
        quantity: project.quantity,
        arrivedAt: project.createdAt,
        status: 'RECEIVED',
        transferredBy: undefined, // Starting station has no transfer
      });
    }

    // Step 2+: Each transfer adds the destination station
    transfers.forEach((transfer, index) => {
      const toStationId =
        typeof transfer.toStation === 'string' ? transfer.toStation : transfer.toStation._id;
      const toStationName =
        typeof transfer.toStation === 'string' ? 'Station' : transfer.toStation.name || 'Station';

      steps.push({
        stationId: toStationId,
        stationName: toStationName,
        isCurrent: index === transfers.length - 1, // Last transfer = current
        quantity: transfer.quantity,
        arrivedAt: transfer.createdAt,
        status: transfer.status,
        transferredBy: getTransferredByName(transfer.createdBy),
      });
    });

    return steps;
  }, [project, transfers]);

  // Layout: zigzag (4 per row, alternating left-to-right and right-to-left)
  const rows = useMemo(() => {
    const result: FlowStep[][] = [];
    for (let i = 0; i < flowSteps.length; i += BOXES_PER_ROW) {
      const row = flowSteps.slice(i, i + BOXES_PER_ROW);
      result.push(row);
    }
    return result;
  }, [flowSteps]);

  if (!isAdminOrManager) {
    return null;
  }

  if (isLoading) {
    return (
      <Box p={5} bg="white" minH="100vh" display="flex" justifyContent="center" alignItems="center">
        <Spinner size="xl" color="#1447E6" />
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={5} bg="white" minH="100vh">
        <Text color="red.500" fontSize="18px">
          {error}
        </Text>
      </Box>
    );
  }

  if (!project) {
    return (
      <Box p={5} bg="white" minH="100vh">
        <Text>Project not found</Text>
      </Box>
    );
  }

  return (
    <Box p={5} bg="white" minH="100vh">
      <BreadCrumb
        segments={[
          { label: "Projects", href: "/projects" },
          { label: project.projectName },
        ]}
      />
      <Box mb={6}>
        <Text fontSize="24px" fontWeight={600} color="#111723" mb={2}>
          Project Flow: {project.projectName}
        </Text>
        <Text color="#4A5565" fontSize="14px">
          Track the journey of this project across stations
        </Text>
      </Box>

      {flowSteps.length === 0 ? (
        <Text color="#4A5565">No flow data available for this project.</Text>
      ) : (
        <Box>
          {rows.map((row, rowIndex) => {
            const isEvenRow = rowIndex % 2 === 0;
            const hasNextRow = rowIndex < rows.length - 1;
            
            // For even rows: boxes go in columns 1,2,3,4
            // For odd rows: boxes go in columns 4,3,2,1 (reversed)
            const paddedRow = [...row];
            // Pad row to BOXES_PER_ROW length with nulls for empty slots
            while (paddedRow.length < BOXES_PER_ROW) {
              paddedRow.push(null as unknown as FlowStep);
            }
            // For odd rows, reverse so first item appears in last column
            const displayRow = isEvenRow ? paddedRow : [...paddedRow].reverse();
            
            return (
              <Box key={rowIndex}>
                {/* Grid row */}
                <Grid 
                  templateColumns={`repeat(${BOXES_PER_ROW}, 1fr)`}
                  gap={4}
                  alignItems="center"
                >
                  {displayRow.map((step, colIndex) => {
                    if (!step) {
                      // Empty cell
                      return <Box key={`empty-${colIndex}`} />;
                    }
                    
                    // Determine if we show an arrow after this box
                    // For even rows: arrow points right (→) if not last box
                    // For odd rows: arrow points left (←) if not last box (visually)
                    const originalIndex = isEvenRow 
                      ? colIndex 
                      : BOXES_PER_ROW - 1 - colIndex;
                    const isLastBox = originalIndex === row.length - 1;
                    const showArrow = !isLastBox && originalIndex < row.length;
                    
                    return (
                      <Flex 
                        key={step.stationId + colIndex} 
                        alignItems="center" 
                        gap={3}
                        justify={isEvenRow ? 'flex-start' : 'flex-end'}
                        direction={isEvenRow ? 'row' : 'row-reverse'}
                      >
                        <FlowBox step={step} />
                        {showArrow && (
                          <Box color="#EAB308" fontSize="28px" fontWeight="bold" lineHeight="1">
                            {isEvenRow ? '→' : '←'}
                          </Box>
                        )}
                      </Flex>
                    );
                  })}
                </Grid>

                {/* Downward arrow */}
                {hasNextRow && (
                  <Grid 
                    templateColumns={`repeat(${BOXES_PER_ROW}, 1fr)`}
                    mt={3}
                    mb={3}
                  >
                    {Array.from({ length: BOXES_PER_ROW }).map((_, colIndex) => {
                      // Arrow goes under the last box of current row
                      // Even row: last box is in last column (index 3)
                      // Odd row: last box is in first column (index 0)
                      const arrowColumn = isEvenRow ? BOXES_PER_ROW - 1 : 0;
                      if (colIndex === arrowColumn) {
                        return (
                          <Flex key={colIndex} justify="center">
                            <Box color="#EAB308" fontSize="28px" fontWeight="bold" lineHeight="1">
                              ↓
                            </Box>
                          </Flex>
                        );
                      }
                      return <Box key={colIndex} />;
                    })}
                  </Grid>
                )}
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};
      )}
    </Box>
  );
};
