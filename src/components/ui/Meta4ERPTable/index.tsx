import type { ReactNode, ComponentProps } from "react";
import { useState, useMemo, useEffect, useRef } from "react";
import { Table, Box, Checkbox, Flex, Text } from "@chakra-ui/react";
import { Meta4ERPSelect } from "../Meta4ERPSelect";
import actionsIcon from "../../../assets/icons/actions-icon.svg";

function buildPageWindow(current: number, total: number): (number | "…")[] {
  if (total <= 8) return Array.from({ length: total }, (_, i) => i + 1);
  const shown = new Set<number>();
  [1, 2, 3].forEach((p) => shown.add(p));
  [total - 1, total].forEach((p) => {
    if (p >= 1) shown.add(p);
  });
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

export interface TableColumn<T> {
  key: keyof T;
  label: string;
  render?: (item: T) => ReactNode;
  width?: string;
  maxWidth?: string;
  align?: "left" | "center" | "right";
  /** Extra props for `Table.Cell` (e.g. `overflow: visible` to avoid CSS ellipsis). */
  cellProps?: Partial<ComponentProps<typeof Table.Cell>>;
}

export interface TableAction<T> {
  icon?: ReactNode;
  onClick?: (item: T, event?: React.MouseEvent) => void;
  tooltip?: string;
  render?: (item: T) => ReactNode;
}

export interface Meta4ERPTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  actions?: TableAction<T>[];
  showCheckboxes?: boolean;
  showRowNumbers?: boolean;
  selectionResetKey?: number;
  onSelectionChange?: (selectedIds: string[]) => void;
  onPageChange?: (pageItemCount: number) => void;
  idKey?: keyof T;
  onRowClick?: (item: T) => void;
  /** Client-side pagination page size. Defaults to 10. Set 0 to disable. */
  pageSize?: number;
  /** Stick the header while the table body scrolls. Pair with maxHeight. */
  stickyHeader?: boolean;
  /** Max height of the scrollable table area when stickyHeader is true (e.g. "600px"). */
  maxHeight?: string;
  /** Rendered instead of an empty tbody when data is empty. */
  emptyState?: ReactNode;
  /** Server-side pagination: current page (1-based). When provided, disables client-side slicing. */
  serverPage?: number;
  /** Server-side pagination: total number of pages. */
  serverTotalPages?: number;
  /** Server-side pagination: called when the user selects a different page. */
  onServerPageChange?: (page: number) => void;
}

export function Meta4ERPTable<T extends object>({
  data,
  columns,
  actions = [],
  showCheckboxes = false,
  showRowNumbers = false,
  selectionResetKey,
  onSelectionChange,
  onPageChange,
  idKey = "id" as keyof T,
  onRowClick,
  pageSize: pageSizeProp,
  stickyHeader = false,
  maxHeight,
  emptyState,
  serverPage,
  serverTotalPages,
  onServerPageChange,
}: Meta4ERPTableProps<T>) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);

  const isServerPaginated = serverPage !== undefined;
  const pageSize = pageSizeProp ?? 10;
  const totalItems = data.length;
  const totalPages = isServerPaginated
    ? (serverTotalPages ?? 1)
    : pageSize > 0 ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;
  const safePage = isServerPaginated
    ? (serverPage ?? 1)
    : Math.min(Math.max(1, currentPage), totalPages);

  const displayedData = useMemo(() => {
    if (isServerPaginated || pageSize <= 0) return data;
    const start = (safePage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [isServerPaginated, data, pageSize, safePage]);

  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    setSelectedIds(new Set());
    onSelectionChange?.([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safePage]);

  const isFirstResetRender = useRef(true);
  useEffect(() => {
    if (isFirstResetRender.current) { isFirstResetRender.current = false; return; }
    setSelectedIds(new Set());
    onSelectionChange?.([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionResetKey]);

  useEffect(() => {
    onPageChange?.(displayedData.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayedData.length]);

  const getItemId = (item: T, index: number): string => {
    const id = item[idKey];
    return id ? String(id) : String(index);
  };

  const handleSelectAll = (checked: boolean) => {
    const source = pageSize > 0 ? displayedData : data;
    if (checked) {
      const allIds: string[] = [];
      for (let index = 0; index < source.length; index++) {
        const globalIndex =
          pageSize > 0 ? (safePage - 1) * pageSize + index : index;
        allIds.push(getItemId(data[globalIndex], globalIndex));
      }
      setSelectedIds(new Set(allIds));
      onSelectionChange?.(allIds);
    } else {
      setSelectedIds(new Set());
      onSelectionChange?.([]);
    }
  };

  const handleSelectItem = (itemId: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(itemId);
    } else {
      newSelected.delete(itemId);
    }
    setSelectedIds(newSelected);
    onSelectionChange?.(Array.from(newSelected));
  };

  const checkData = pageSize > 0 ? displayedData : data;
  const checkIndices =
    pageSize > 0
      ? Array.from(
          { length: checkData.length },
          (_, i) => (safePage - 1) * pageSize + i,
        )
      : data.map((_, i) => i);
  const isAllSelected =
    checkData.length > 0 &&
    checkData.every((_, i) =>
      selectedIds.has(getItemId(data[checkIndices[i]], checkIndices[i])),
    );

  const renderCell = (item: T, column: TableColumn<T>): ReactNode => {
    if (column.render) {
      return column.render(item);
    }
    const value = item[column.key];
    return String(value ?? "");
  };

  if (displayedData.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <Box
      color="#4A5565"
      borderRadius="12px"
      overflow="hidden"
      border="1px solid #E5E5E5"
      style={{ "--chakra-colors-border": "#E7EBF0" } as React.CSSProperties}>
      <Box
        overflowX="auto"
        overflowY={stickyHeader ? "auto" : undefined}
        maxH={stickyHeader ? maxHeight : undefined}>
        <Table.Root
          stickyHeader={stickyHeader}
          size="md"
          variant="outline"
          showColumnBorder
          css={{
            "& tr th, & tr td": {
              borderColor: "#E7EBF0",
            },
          }}>
          <Table.Header>
            <Table.Row fontWeight={600} bg="#102A3C">
              {showRowNumbers && !showCheckboxes && (
                <Table.ColumnHeader
                  fontWeight={600}
                  width="50px"
                  color="white"
                  fontSize="14px"
                  py={2.5}
                  borderRight="1px solid #E7EBF0"
                  textAlign="center">
                  #
                </Table.ColumnHeader>
              )}
              {showCheckboxes && (
                <Table.ColumnHeader
                  fontWeight={600}
                  width="50px"
                  borderRight="1px solid #E7EBF0">
                  <Box display="flex" justifyContent="center">
                    <Checkbox.Root
                      checked={isAllSelected}
                      onCheckedChange={(e) => handleSelectAll(!!e.checked)}>
                      <Checkbox.HiddenInput />
                      <Checkbox.Control borderRadius="4px" bg="#F3F3F5" />
                    </Checkbox.Root>
                  </Box>
                </Table.ColumnHeader>
              )}

              {columns.map((column, colIndex) => (
                <Table.ColumnHeader
                  key={String(column.key)}
                  width={column.width}
                  maxW={column.maxWidth}
                  textAlign={column.align || "left"}
                  color="white"
                  fontSize="14px"
                  fontWeight={500}
                  py={2.5}
                  borderRight={
                    colIndex < columns.length - 1 || actions.length > 0
                      ? "1px solid #E7EBF0"
                      : undefined
                  }>
                  {column.label}
                </Table.ColumnHeader>
              ))}

              {actions.length > 0 && (
                <Table.ColumnHeader
                  fontSize="14px"
                  color="white"
                  fontWeight={500}
                  py={2.5}
                  textAlign="center">
                  Actions
                </Table.ColumnHeader>
              )}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {displayedData.map((item, index) => {
              const globalIndex =
                pageSize > 0 ? (safePage - 1) * pageSize + index : index;
              const itemId = getItemId(item, globalIndex);
              const isSelected = selectedIds.has(itemId);

              return (
                <Table.Row
                  key={itemId}
                  bg={isSelected ? "#D2D9E4" : undefined}
                  _hover={{ bg: isSelected ? "#D2D9E4" : "#EEF2F7" }}
                  cursor={onRowClick ? "pointer" : "default"}
                  onMouseEnter={() => setHoveredRowId(itemId)}
                  onMouseLeave={() => setHoveredRowId(null)}
                  onClick={() => {
                    if (onRowClick) {
                      onRowClick(item);
                    }
                  }}>
                  {showRowNumbers && !showCheckboxes && (
                    <Table.Cell borderRight="1px solid #E7EBF0" textAlign="center">
                      <Text fontSize="13px" color="#8C9BB0" fontWeight={500}>
                        {globalIndex + 1}
                      </Text>
                    </Table.Cell>
                  )}
                  {showCheckboxes && (
                    <Table.Cell borderRight="1px solid #E7EBF0">
                      <Box
                        display="flex"
                        justifyContent="center"
                        alignItems="center"
                        h="100%"
                        onClick={(e) => e.stopPropagation()}>
                        {isSelected || hoveredRowId === itemId ? (
                          <Checkbox.Root
                            checked={isSelected}
                            onCheckedChange={(e) =>
                              handleSelectItem(itemId, !!e.checked)
                            }>
                            <Checkbox.HiddenInput />
                            <Checkbox.Control borderRadius="4px" />
                          </Checkbox.Root>
                        ) : (
                          <Text
                            fontSize="13px"
                            color="#8C9BB0"
                            fontWeight={500}>
                            {globalIndex + 1}
                          </Text>
                        )}
                      </Box>
                    </Table.Cell>
                  )}

                  {columns.map((column, colIndex) => (
                    <Table.Cell
                      key={String(column.key)}
                      py={4}
                      maxW={column.maxWidth}
                      textAlign={column.align || "left"}
                      borderRight={
                        colIndex < columns.length - 1 || actions.length > 0
                          ? "1px solid #E7EBF0"
                          : undefined
                      }
                      {...column.cellProps}>
                      {renderCell(item, column)}
                    </Table.Cell>
                  ))}

                  {actions.length > 0 && (
                    <Table.Cell py={4} textAlign="center">
                      <Flex gap={2} justifyContent="center">
                        {actions.map((action, actionIndex) => {
                          if (action.render) {
                            return (
                              <Box
                                key={actionIndex}
                                title={action.tooltip}
                                onClick={(e) => e.stopPropagation()}>
                                {action.render(item)}
                              </Box>
                            );
                          }
                          return (
                            <Box
                              key={actionIndex}
                              display={"flex"}
                              justifyContent={"center"}
                              cursor="pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                action.onClick?.(item, e);
                              }}
                              title={action.tooltip}>
                              <img
                                src={actionsIcon}
                                alt="actions"
                                width={20}
                                height={20}
                              />
                            </Box>
                          );
                        })}
                      </Flex>
                    </Table.Cell>
                  )}
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Root>
      </Box>

      {(isServerPaginated ? totalPages > 1 : pageSize > 0 && totalItems > pageSize) && (
        <Box
          fontSize="14px"
          bg="white"
          p="16px"
          borderTop="1px solid #E7EBF0"
          display="grid"
          gridTemplateColumns="1fr auto 1fr"
          alignItems="center">
          {/* Left spacer */}
          <Box />

          {/* Page numbers — centered */}
          <Flex
            gap="6px"
            alignItems="center"
            flexWrap="wrap"
            justifyContent="center">
            {buildPageWindow(safePage, totalPages).map((p, i) =>
              p === "…" ? (
                <Text key={`ellipsis-${i}`} color="#5E7490" px="4px">
                  …
                </Text>
              ) : (
                <Box
                  key={p}
                  as="button"
                  px="8px"
                  py="4px"
                  borderRadius="6px"
                  border={safePage === p ? "1px solid #0C5696" : "none"}
                  bg="transparent"
                  color={safePage === p ? "#102A3C" : "#5E7490"}
                  cursor="pointer"
                  fontWeight={safePage === p ? 600 : 400}
                  onClick={() => isServerPaginated ? onServerPageChange?.(p as number) : setCurrentPage(p as number)}>
                  {p}
                </Box>
              ),
            )}
          </Flex>

          {/* Go to page — right-aligned */}
          <Flex alignItems="center" gap="8px" justifyContent="flex-end">
            <Text color="#5E7490" whiteSpace="nowrap">
              Go to page
            </Text>
            <Meta4ERPSelect
              options={Array.from({ length: totalPages }, (_, i) => ({
                label: String(i + 1),
                value: String(i + 1),
              }))}
              value={String(safePage)}
              onChange={(val) => isServerPaginated ? onServerPageChange?.(Number(val)) : setCurrentPage(Number(val))}
              width="80px"
              border="1px solid #D1D5DC"
            />
          </Flex>
        </Box>
      )}
    </Box>
  );
}
