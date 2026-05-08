import { Box, Text } from "@chakra-ui/react";

interface DescriptionBlockProps {
  description?: string;
}

export function DescriptionBlock({ description }: DescriptionBlockProps) {
  return (
    <Box borderY="1px solid #E4E7EC" px={5} py={12} bg="#F3F5F8">
      <Text color="#102A3C" fontSize="22px" fontWeight={600}>
        Project Description
      </Text>
      <Text color="#5E7490" mt={3}>
        {description || "No description provided."}
      </Text>
    </Box>
  );
}
