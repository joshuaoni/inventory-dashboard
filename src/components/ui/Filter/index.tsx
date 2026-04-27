import { Box, Image } from "@chakra-ui/react";
import filterIcon from "../../../assets/icons/filter-icon.svg";

interface FilterProps {
  onClick?: () => void;
}

export const Filter = ({ onClick }: FilterProps) => {
  return (
    <Box
      as="button"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      p={2}
      borderRadius="8px"
      border="1px solid #D2D9E4"
      cursor="pointer"
      h="40px"
      w="40px"
      onClick={onClick}
    >
      <Image src={filterIcon} alt="Filter Icon" boxSize="18px" />
    </Box>
  );
};
