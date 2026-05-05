import { useState, useRef, useEffect, useMemo } from "react";
import { Box, Flex, Text, Button, Portal } from "@chakra-ui/react";
import { ChevronDown, ListFilter } from "lucide-react";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { Meta4ERPButton } from "../ui/Meta4ERPButton";
import {
  PROJECT_TABLE_FILTER_STATUS_OPTIONS,
  type ProjectTableFiltersState,
  defaultProjectTableFilters,
  projectTableFiltersAreActive,
} from "../../utils/projectTableFilters";

const PHASE_OPTIONS = [
  { label: "All phases", value: "all" },
  { label: "Design", value: "design" },
  { label: "Production Ready", value: "production_ready" },
  { label: "Production", value: "production" },
];

const FILTER_FIELD_OPTIONS = [
  { label: "Start date", value: "start" },
  { label: "End date", value: "end" },
  { label: "Project status", value: "status" },
  { label: "Project phase", value: "phase" },
] as const;

type FilterFieldKey = (typeof FILTER_FIELD_OPTIONS)[number]["value"];

const ALL_FIELD_KEYS: FilterFieldKey[] = ["start", "end", "status", "phase"];

interface ProjectTableFiltersBarProps {
  filters: ProjectTableFiltersState;
  onChange: (next: ProjectTableFiltersState) => void;
  isMobile: boolean;
  /** When true, no top margin — for placing beside Create / Export on one row. */
  inline?: boolean;
}

/** Select dropdowns render in a Portal outside the filter panel; ignore those clicks for “click outside”. */
function isPointerOnPortaledSelectOverlay(
  target: EventTarget | null,
  panelEl: HTMLElement | null,
): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('[role="listbox"]') || target.closest('[role="option"]')) {
    return true;
  }
  const selectRoot = target.closest('[class*="chakra-select"]');
  if (selectRoot && panelEl && !panelEl.contains(selectRoot)) {
    return true;
  }
  return false;
}

function countActiveFilterValues(f: ProjectTableFiltersState): number {
  let n = 0;
  if (f.startDateFrom) n += 1;
  if (f.endDateTo) n += 1;
  if (f.statusValues.length > 0) n += 1;
  if (f.phase !== "all") n += 1;
  return n;
}

export const ProjectTableFiltersBar = ({
  filters,
  onChange,
  isMobile,
  inline = false,
}: ProjectTableFiltersBarProps) => {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(
    null,
  );
  const [visibleFields, setVisibleFields] = useState<FilterFieldKey[]>([
    ...ALL_FIELD_KEYS,
  ]);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeCount = useMemo(
    () => countActiveFilterValues(filters),
    [filters],
  );

  const patch = (partial: Partial<ProjectTableFiltersState>) => {
    onChange({ ...filters, ...partial });
  };

  const clear = () => onChange(defaultProjectTableFilters());

  useEffect(() => {
    if (open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = 340;
      const left = Math.min(rect.left, window.innerWidth - menuWidth - 12);
      setMenuPos({ top: rect.bottom + 6, left: Math.max(8, left) });
    } else {
      setMenuPos(null);
    }
  }, [open]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || triggerRef.current?.contains(t)) {
        return;
      }
      if (isPointerOnPortaledSelectOverlay(e.target, menuRef.current)) {
        return;
      }
      setOpen(false);
    };
    if (open) {
      document.addEventListener("mousedown", onDown);
      return () => document.removeEventListener("mousedown", onDown);
    }
  }, [open]);

  const showStart = visibleFields.includes("start");
  const showEnd = visibleFields.includes("end");
  const showStatus = visibleFields.includes("status");
  const showPhase = visibleFields.includes("phase");

  return (
    <Box mt={inline ? 0 : 4} w={isMobile ? "100%" : "auto"} flexShrink={0}>
      <Box
        ref={triggerRef}
        w={isMobile ? "100%" : "auto"}
        display="inline-block">
        <Meta4ERPButton
          bg="white"
          color="#111723"
          border="1px solid #D1D5DC"
          _hover={{ bg: "#F5F5F5" }}
          width={isMobile ? "100%" : "auto"}
          py="8px"
          onClick={() => setOpen((o) => !o)}
          display="flex"
          alignItems="center"
          justifyContent="center"
          gap={2}>
          <ListFilter size={18} aria-hidden strokeWidth={2} />
          Filters
          {activeCount > 0 && (
            <Box
              as="span"
              minW="20px"
              h="20px"
              px={1}
              borderRadius="full"
              bg="#1447E6"
              color="white"
              fontSize="11px"
              fontWeight={700}
              lineHeight="20px"
              textAlign="center">
              {activeCount}
            </Box>
          )}
          <ChevronDown size={16} aria-hidden />
        </Meta4ERPButton>
      </Box>

      {open && menuPos && (
        <Portal>
          <Box
            ref={menuRef}
            position="fixed"
            top={`${menuPos.top}px`}
            left={`${menuPos.left}px`}
            bg="white"
            border="1px solid #E2E8F0"
            borderRadius="12px"
            boxShadow="0 8px 24px rgba(0,0,0,0.12)"
            zIndex={10000}
            w="min(340px, calc(100vw - 24px))"
            maxH="min(85vh, 520px)"
            overflowY="auto"
            p={4}>
            <Flex justify="space-between" align="flex-start" gap={2} mb={3}>
              <Box flex={1}>
                <Text fontSize="sm" fontWeight={600} color="#111723">
                  Filter projects
                </Text>
                <Text fontSize="xs" color="#64748B" mt={0.5}>
                  Choose which fields to use, then set values below.
                </Text>
              </Box>
              {projectTableFiltersAreActive(filters) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  color="#1447E6"
                  fontWeight={500}
                  flexShrink={0}
                  onClick={clear}>
                  Clear all
                </Button>
              )}
            </Flex>

            <Box mb={4}>
              <Meta4ERPSelect
                label="Filter by"
                placeholder="Select filter fields"
                options={[...FILTER_FIELD_OPTIONS]}
                multiple
                value={visibleFields}
                onChange={(v) => {
                  const next = (v as FilterFieldKey[]).filter((k) =>
                    ALL_FIELD_KEYS.includes(k),
                  );
                  setVisibleFields(next);
                }}
                zIndex={10001}
              />
            </Box>

            {visibleFields.length === 0 ? (
              <Text fontSize="sm" color="#64748B" py={2}>
                Select one or more options in &quot;Filter by&quot; to show
                those filters.
              </Text>
            ) : (
              <Flex direction="column" gap={4}>
                {showStart && (
                  <Meta4ERPInputField
                    label="Start date"
                    type="date"
                    value={filters.startDateFrom}
                    onChange={(e) => patch({ startDateFrom: e.target.value })}
                    width="100%"
                  />
                )}
                {showEnd && (
                  <Meta4ERPInputField
                    label="End date (deadline)"
                    type="date"
                    value={filters.endDateTo}
                    onChange={(e) => patch({ endDateTo: e.target.value })}
                    width="100%"
                  />
                )}
                {showStatus && (
                  <Meta4ERPSelect
                    label="Project status"
                    placeholder="All statuses"
                    options={PROJECT_TABLE_FILTER_STATUS_OPTIONS}
                    multiple
                    value={filters.statusValues}
                    onChange={(v) =>
                      patch({
                        statusValues:
                          v as ProjectTableFiltersState["statusValues"],
                      })
                    }
                    zIndex={10001}
                  />
                )}
                {showPhase && (
                  <Meta4ERPSelect
                    label="Project phase"
                    placeholder="All phases"
                    options={PHASE_OPTIONS}
                    value={filters.phase}
                    onChange={(v) =>
                      patch({
                        phase: (v ||
                          "all") as ProjectTableFiltersState["phase"],
                      })
                    }
                    zIndex={10001}
                  />
                )}
              </Flex>
            )}

            <Text fontSize="xs" color="#64748B" mt={4} lineHeight="1.45">
              Start date uses project start; end date uses deadline. Leave dates
              empty to include all.
            </Text>
          </Box>
        </Portal>
      )}
    </Box>
  );
};
