import { Box, Flex, Image, Text } from "@chakra-ui/react";
import type { ReactNode } from "react";

interface DetailRowProps {
  icon: string;
  label: string;
  value: ReactNode;
}

export function DetailRow({ icon, label, value }: DetailRowProps) {
  return (
    <>
      <Flex gap={2} alignItems="center">
        <Image src={icon} alt="" boxSize="21px" />
        <Text fontSize="16px" fontWeight={500} color="#223E58">
          {label}
        </Text>
      </Flex>
      <Box>
        {typeof value === "string" ? (
          <Text fontSize="16px" color="#4A5565">
            {value || "—"}
          </Text>
        ) : (
          value
        )}
      </Box>
    </>
  );
}
