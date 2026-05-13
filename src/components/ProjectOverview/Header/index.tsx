import { Box, Flex, Text } from "@chakra-ui/react";
import { EditProjectDropdown } from "../../NewProjectPopup/EditProjectDropdown";
import type { Project } from "../../../store/projectStore";

interface ProjectOverviewHeaderProps {
  project: Project;
  isAdmin: boolean;
  onEditDetails: () => void;
  onEditQuantity: () => void;
}

export function ProjectOverviewHeader({
  project,
  isAdmin,
  onEditDetails,
  onEditQuantity,
}: ProjectOverviewHeaderProps) {
  return (
    <Flex
      gap={3}
      alignItems="center"
      mb={5}
      flexWrap="wrap"
      px={{ base: 4, md: 7 }}>
      <Box flex={1} minW={0}>
        <Flex alignItems="center" gap={2} flexWrap="wrap">
          <Text color="#102A3C" fontSize="32px" fontWeight={700}>
            {project.name}
          </Text>
          {project.projectTag === "PROTOTYPE" && (
            <Box
              as="span"
              px={2}
              py={0.5}
              borderRadius="12px"
              bg="#EDF4FF"
              color="#084278"
              fontSize="12px"
              fontWeight={600}>
              PT
            </Box>
          )}
          {project.projectTag === "MASS_PRODUCTION" && (
            <Box
              as="span"
              px={2}
              py={0.5}
              borderRadius="12px"
              bg="#EDF4FF"
              color="#347FF4"
              fontSize="12px"
              fontWeight={600}>
              MP
            </Box>
          )}
        </Flex>
        {project.idTag && (
          <Text fontSize="sm" fontWeight={500} color="#4A5565" mt={0.5}>
            {project.idTag}
          </Text>
        )}
      </Box>

      <Flex gap={2} flexWrap="wrap">
        {isAdmin && project.status !== "Archived" && (
          <EditProjectDropdown
            onEditDetails={onEditDetails}
            onEditQuantity={onEditQuantity}
          />
        )}
      </Flex>
    </Flex>
  );
}
