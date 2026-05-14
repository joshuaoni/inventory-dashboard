import { Button, Flex } from "@chakra-ui/react";
import { X } from "lucide-react";
import { Meta4ERPInputField } from "../../ui/Meta4ERPInputField";
import { SearchIcon } from "../../ui/icons/SearchIcon";

type FilterValue = "all" | "production" | "design";

interface WorkstationListHeaderProps {
  search: string;
  onSearchChange: (value: string) => void;
  isMobile: boolean;
  filter: FilterValue;
  onFilterChange: (value: FilterValue) => void;
}

export function WorkstationListHeader({
  search,
  onSearchChange,
  isMobile,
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
    <>
      <Flex
        flexDirection={isMobile ? "column" : "row"}
        justifyContent="space-between"
        gap={4}
        mb={8}>
        <Flex gap={3} alignItems={"center"}>
          <Meta4ERPInputField
            icon={SearchIcon}
            type="text"
            width={isMobile ? "100%" : "340px"}
            placeholder="Search using workstation name"
            border="1px solid #D2D9E4"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          <Button
            borderRadius="8px"
            size="sm"
            gap={1}
            {...(filter === "all" ? activeStyle : inactiveStyle)}
            onClick={() => onFilterChange("all")}>
            All
            {filter === "all" && <X size={14} color="#DC2626" />}
          </Button>
          <Button
            borderRadius="8px"
            size="sm"
            {...(filter === "production" ? activeStyle : inactiveStyle)}
            onClick={() => onFilterChange("production")}>
            Production Workstation
          </Button>
          <Button
            borderRadius="8px"
            size="sm"
            {...(filter === "design" ? activeStyle : inactiveStyle)}
            onClick={() => onFilterChange("design")}>
            Design Workstation
          </Button>
        </Flex>
      </Flex>
    </>
  );
}
