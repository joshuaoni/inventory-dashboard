import { Box, Flex, Text } from "@chakra-ui/react";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function buildPageWindow(current: number, total: number): (number | "…")[] {
  if (total <= 8) return Array.from({ length: total }, (_, i) => i + 1);

  const shown = new Set<number>();

  [1, 2, 3].forEach((p) => shown.add(p));
  [total - 1, total].forEach((p) => { if (p >= 1) shown.add(p); });

  [current - 1, current, current + 1].forEach((p) => {
    if (p >= 1 && p <= total) shown.add(p);
  });

  const sorted = Array.from(shown).sort((a, b) => a - b);

  const result: (number | "…")[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push("…");
    result.push(sorted[i]);
  }
  return result;
}

export const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
}: PaginationProps) => {
  if (totalPages <= 1) return null;

  const pages = buildPageWindow(currentPage, totalPages);

  const pageOptions = Array.from({ length: totalPages }, (_, i) => ({
    label: String(i + 1),
    value: String(i + 1),
  }));

  return (
    <Box
      fontSize="14px"
      bg="white"
      p="16px"
      mt="16px"
      display="grid"
      gridTemplateColumns="1fr auto 1fr"
      alignItems="center"
    >
      {/* Left spacer */}
      <Box />

      {/* Page numbers — centered */}
      <Flex gap="6px" alignItems="center" flexWrap="wrap" justifyContent="center">
        {pages.map((p, i) =>
          p === "…" ? (
            <Text key={`ellipsis-${i}`} color="#5E7490" px="4px">…</Text>
          ) : (
            <Box
              key={p}
              as="button"
              px="8px"
              py="4px"
              borderRadius="6px"
              border={currentPage === p ? "1px solid #0C5696" : "none"}
              bg="transparent"
              color={currentPage === p ? "#102A3C" : "#5E7490"}
              cursor="pointer"
              fontWeight={currentPage === p ? 600 : 400}
              onClick={() => onPageChange(p as number)}
            >
              {p}
            </Box>
          ),
        )}
      </Flex>

      {/* Go to page — right-aligned */}
      <Flex alignItems="center" gap="8px" justifyContent="flex-end">
        <Text color="#5E7490" whiteSpace="nowrap">Go to page</Text>
        <Meta4ERPSelect
          options={pageOptions}
          value={String(currentPage)}
          onChange={(val) => onPageChange(Number(val))}
          width="80px"
          border="1px solid #D1D5DC"
        />
      </Flex>
    </Box>
  );
};
