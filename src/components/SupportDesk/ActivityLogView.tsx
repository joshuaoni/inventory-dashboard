import { Box, Flex, Text, Image, Badge, VStack, Spinner } from "@chakra-ui/react";
import { ActivityIcon } from "./ActivityIcon";
import calendarIcon from "../../assets/icons/calendar-03.svg";
import { useQuery } from "@tanstack/react-query";
import { fetchRequestActivity } from "../../api/support";
import { useAuthStore } from "../../store/authStore";

export interface ActivityLogViewProps {
  requestId: string;
}

export const ActivityLogView = ({ requestId }: ActivityLogViewProps) => {
  const token = useAuthStore((s) => s.token);

  const { data, isLoading, error } = useQuery({
    queryKey: ["request-activity", requestId, token],
    queryFn: () => fetchRequestActivity(requestId, token ?? undefined),
    enabled: !!requestId && !!token,
  });

  if (isLoading) {
    return (
      <Flex justify="center" align="center" minH="200px">
        <Spinner color="#1A56C4" />
      </Flex>
    );
  }

  if (error) {
    return (
      <Flex justify="center" align="center" minH="200px">
        <Text color="red.500">Failed to load activity log.</Text>
      </Flex>
    );
  }

  const activities = data?.activities || [];

  return (
    <Box>
      <Text fontWeight={600} color="#102A3C" mb={6}  pt={{base: 4, md: 0}} fontSize={{base: "14px", md: "18px"}}>
        Activity Log
      </Text>
      <VStack align="stretch" gap={0} position="relative">
        {/* Timeline Line */}
        <Box
          position="absolute"
          left="20px"
          top="10px"
          bottom="10px"
          w="2px"
          bg="#D2D9E4"
          zIndex={0}
        />

        {activities.map((act, idx) => (
          <VStack key={idx} align="stretch" gap={4} mb={6} position="relative" zIndex={1}>
            {act.date && (
              <Flex align="center" gap={4} mb={2}>
                <Box bg="#F3F5F8" p={2} borderRadius="8px" border="1px solid #D1D5DC">
                  <Image src={calendarIcon} boxSize="18px" />
                </Box>
                <Badge
                  px={6}
                  py={2}
                  borderRadius="22px"
                  bg="white"
                  border="1px solid #EEF2F7"
                  color="#102A3C"
                  textTransform="none"
                  fontSize="14px"
                  fontWeight={500}
                >
                  {act.date}
                </Badge>
              </Flex>
            )}

            <Flex align="start" gap={6}>
              <ActivityIcon type={act.type} />
              <Flex flex={1} justifyContent="space-between" pt={1}>
                <Box flex={1}>
                  {act.type === "raised" && (
                    <Text color="#102A3C" fontSize="16px">
                      <Text as="span" fontWeight={500}>{act.user}</Text> {act.action}
                    </Text>
                  )}
                  {act.type === "status" && (
                    <Text color="#5E7490" fontSize="16px">
                      {act.action}{" "}
                      <Text as="span" fontWeight={500} color="#102A3C">
                        {act.value}
                      </Text>
                    </Text>
                  )}
                  {act.type === "assigned" && (
                    <Text color="#5E7490" fontSize="16px">
                      {act.action}{" "}
                      <Text as="span" fontWeight={500} color="#102A3C">{act.user}</Text> by{" "}
                      <Text as="span" fontWeight={500} color="#102A3C">{act.by}</Text>
                    </Text>
                  )}
                  {act.type === "comment" && (
                    <VStack align="stretch" gap={3}>
                      <Text color="#102A3C" fontSize="16px">
                        <Text as="span" fontWeight={500}>{act.user}</Text>{" "}
                        <Text as="span" color="#5E7490">{act.action}</Text>
                      </Text>
                      {act.comment && (
                        <Box
                          bg="#F3F5F8"
                          p={4}
                          borderRadius="8px"
                          borderLeft="2px solid #1A56C4"
                          w="100%"
                        >
                          <Text fontStyle="italic" color="#102A3C">
                            "{act.comment}"
                          </Text>
                        </Box>
                      )}
                    </VStack>
                  )}
                </Box>
                <Text color="#102A3C" fontSize="14px">
                  {act.time}
                </Text>
              </Flex>
            </Flex>
          </VStack>
        ))}
      </VStack>
    </Box>
  );
};
