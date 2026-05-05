import type { ReactNode } from "react";
import { Box } from "@chakra-ui/react";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <Box
      px={{ base: "16px", md: "36px" }}
      py={{ base: 4, sm: 6 }}
      maxW="1600px"
      mx="auto">
      {children}
    </Box>
  );
}
