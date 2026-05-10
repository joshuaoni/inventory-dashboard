import type { ReactNode } from "react";
import { Box } from "@chakra-ui/react";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <Box
      px={{ base: "12px", md: "20px" }}
      py={{ base: 3, sm: 4 }}
      maxW="1600px"
      mx="auto">
      {children}
    </Box>
  );
}
