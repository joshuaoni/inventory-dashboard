import { Button, Flex } from "@chakra-ui/react";
import { X } from "lucide-react";
import { Meta4ERPInputField } from "../../ui/Meta4ERPInputField";
import { SearchIcon } from "../../ui/icons/SearchIcon";

type FilterValue = "all" | "production" | "design";

interface WorkstationListHeaderProps {
  search: string;
  onSearchChange: (value: string) => void;
  filter: FilterValue;
  onFilterChange: (value: FilterValue) => void;
}

export function WorkstationListHeader({
  search,
  onSearchChange,
  filter,
  onFilterChange,
}: WorkstationListHeaderProps) {
  const activeStyle = {
    bg: "white",
    border: "1px solid #7FB8EC",
    color: "#0C5696",
  };
  const inactiveStyle = {
    bg: "white",
    border: "1px solid #D2D9E4",
    color: "#8C9BB0",
  };

  return (
    <Flex
      flexDirection={{ base: "column", md: "row" }}
      alignItems={{ md: "center" }}
      gap={3}
      mb={8}>
      <Meta4ERPInputField
        icon={SearchIcon}
        type="text"
        width={{ base: "100%", md: "340px" }}
        placeholder="Search using workstation name"
        border="1px solid #D2D9E4"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <Flex
        gap={2}
        overflowX="auto"
        flexShrink={0}
        flexWrap="nowrap"
        pb={{ base: 1, md: 0 }}>
        <Button
          borderRadius="8px"
          size={{ base: "xs", md: "sm" }}
          gap={1}
          flexShrink={0}
          fontSize={{ base: "11px", md: "16px" }}
          {...(filter === "all" ? activeStyle : inactiveStyle)}
          onClick={() => onFilterChange("all")}>
          All
          {filter === "all" && <X size={14} color="#DC2626" />}
        </Button>
        <Button
          borderRadius="8px"
          size={{ base: "xs", md: "sm" }}
          flexShrink={0}
          fontSize={{ base: "11px", md: "16px" }}
          {...(filter === "production" ? activeStyle : inactiveStyle)}
          onClick={() => onFilterChange("production")}>
          Production Workstation
        </Button>
        <Button
          borderRadius="8px"
          size={{ base: "xs", md: "sm" }}
          fontSize={{ base: "11px", md: "16px" }}
          flexShrink={0}
          {...(filter === "design" ? activeStyle : inactiveStyle)}
          onClick={() => onFilterChange("design")}>
          Design Workstation
        </Button>
      </Flex>
    </Flex>
  );
}
