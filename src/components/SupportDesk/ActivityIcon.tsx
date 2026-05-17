import { Box, Image } from "@chakra-ui/react";
import laptopYellowIcon from "../../assets/icons/laptop-yellow.svg";
import laptopBlueIcon from "../../assets/icons/laptop-blue.svg";
import assignmentsIcon from "../../assets/icons/assignments.svg";
import commentIcon from "../../assets/icons/comment-purple.svg";

interface ActivityIconProps {
  type: string;
}

export const ActivityIcon = ({ type }: ActivityIconProps) => {
  const getIconProps = () => {
    switch (type) {
      case "raised":
        return { icon: laptopYellowIcon, bg: "#FFF9EB", color: "#E4A614" };
      case "status":
        return { icon: laptopBlueIcon, bg: "#EEF5FF", color: "#1A56C4" };
      case "assigned":
        return { icon: assignmentsIcon, bg: "#EEF5FF", color: "#1A56C4" };
      case "comment":
        return { icon: commentIcon, bg: "#F8EEFF", color: "#9B1AC4" };
      default:
        return { icon: laptopBlueIcon, bg: "#F3F5F8", color: "#7890A2" };
    }
  };

  const props = getIconProps();

  return (
    <Box
      bg={props.bg}
      p={2.5}
      borderRadius="full"
      display="flex"
      alignItems="center"
      justifyContent="center"
      boxShadow="0 0 0 4px white"
    >
      <Image src={props.icon} boxSize="18px" />
    </Box>
  );
};
