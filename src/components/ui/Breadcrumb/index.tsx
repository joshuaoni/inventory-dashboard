import { Flex, Text } from "@chakra-ui/react";
import { Link, useNavigate } from "react-router-dom";
import chevronLeft from "../../../assets/icons/chevron-left.svg";

interface BreadCrumbSegment {
  label: string;
  href?: string;
}

interface BreadCrumbProps {
  segments: BreadCrumbSegment[];
}

export const BreadCrumb = ({ segments }: BreadCrumbProps) => {
  const navigate = useNavigate();

  return (
    <Flex alignItems="center" gap="4px" mt={2} mb="2rem">
      <img
        src={chevronLeft}
        alt="Back"
        width="18"
        height="20"
        style={{ cursor: "pointer", flexShrink: 0 }}
        onClick={() => navigate(-1)}
      />
      {segments.map((seg, i) => (
        <Flex key={i} alignItems="center" gap="6px">
          {i > 0 && (
            <Text fontSize="14px" color="#8A9AB0" userSelect="none">
              /
            </Text>
          )}
          {seg.href ? (
            <Link to={seg.href} style={{ textDecoration: "none" }}>
              <Text
                fontSize="14px"
                color="#223E58"
                fontWeight={500}
                _hover={{ textDecoration: "underline" }}>
                {seg.label}
              </Text>
            </Link>
          ) : (
            <Text fontSize="14px" color="#223E58" fontWeight={500}>
              {seg.label}
            </Text>
          )}
        </Flex>
      ))}
    </Flex>
  );
};
