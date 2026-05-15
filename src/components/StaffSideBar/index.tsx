import { useState } from "react";
import { Box, Flex, Text, Image } from "@chakra-ui/react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import meta4Logo from "../../assets/meta4.png";
import cautionIcon from "../../assets/icons/alert-02.png";
import { useAuthStore } from "../../store/authStore";

export const STAFF_SIDEBAR_W = "260px";

const VISIBLE_COUNT = 2;

export const StaffSideBar = () => {
  const location = useLocation();
  const { currentUserProfile } = useAuthStore();
  const [expanded, setExpanded] = useState(false);

  const stations = currentUserProfile?.stations ?? [];
  const visible = expanded ? stations : stations.slice(0, VISIBLE_COUNT);

  const activeWorkstationId = location.pathname.startsWith("/workstation/")
    ? location.pathname.split("/")[2]
    : null;

  return (
    <Box
      position="fixed"
      top={0}
      left={0}
      w={STAFF_SIDEBAR_W}
      h="100vh"
      bg="white"
      borderRight="1px solid #E7EBF0"
      zIndex={100}
      display="flex"
      flexDirection="column">
      {/* Logo */}
      <Flex align="center" px={6} pt={7} pb={0}>
        <Image src={meta4Logo} alt="Meta4" h="25px" objectFit="contain" />
      </Flex>

      {/* Divider */}
      <Box mx={6} mt={4} h="1px" bg="#E7EBF0" />

      {/* Nav */}
      <Flex direction="column" gap={8} px="21px" mt={6} flex={1} overflow="hidden">

        {/* Workstation */}
        {stations.length > 0 && (
          <Box>
            <Text
              fontSize="14px"
              fontWeight="600"
              color="#8C9BB0"
              textTransform="uppercase"
              letterSpacing="0.5px"
              mb={4}>
              Workstation
            </Text>
            <Flex direction="column" gap={2}>
              {visible.map((station) => {
                const active = station.id === activeWorkstationId;
                return (
                  <Link
                    key={station.id}
                    to={`/workstation/${station.id}`}
                    style={{ display: "block" }}>
                    <Box
                      px={3}
                      py={2}
                      borderRadius="4px"
                      bg={active ? "#111723" : "transparent"}
                      _hover={{ bg: active ? "#111723" : "#F5F7FA" }}
                      cursor="pointer"
                      transition="background 0.15s">
                      <Text
                        fontSize="16px"
                        fontWeight="400"
                        color={active ? "white" : "#223E58"}
                        whiteSpace="nowrap"
                        overflow="hidden"
                        textOverflow="ellipsis">
                        {station.name}
                      </Text>
                    </Box>
                  </Link>
                );
              })}

              {stations.length > VISIBLE_COUNT && (
                <Flex
                  align="center"
                  justify="space-between"
                  px={3}
                  h="34px"
                  cursor="pointer"
                  onClick={() => setExpanded((v) => !v)}>
                  <Text fontSize="12px" fontWeight="600" color="#8C9BB0" textTransform="capitalize">
                    {expanded ? "See Less" : "See More"}
                  </Text>
                  <Box color="#8C9BB0">
                    {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </Box>
                </Flex>
              )}
            </Flex>
          </Box>
        )}

        {/* General */}
        <Box>
          <Text
            fontSize="14px"
            fontWeight="600"
            color="#8C9BB0"
            textTransform="uppercase"
            letterSpacing="0.5px"
            mb={4}>
            General
          </Text>
          <Link to="/support-desk" style={{ display: "block" }}>
            <Flex
              align="center"
              gap={3}
              px={3}
              py={2}
              borderRadius="4px"
              bg={location.pathname === "/support-desk" || location.pathname === "/support-desk/admin-review" ? "#111723" : "transparent"}
              _hover={{
                bg: location.pathname === "/support-desk" || location.pathname === "/support-desk/admin-review" ? "#111723" : "#F5F7FA",
              }}
              cursor="pointer"
              transition="background 0.15s">
              <Image
                src={cautionIcon}
                alt=""
                w="20px"
                h="20px"
                filter={
                  location.pathname === "/support-desk"
                    ? "brightness(0) invert(1)"
                    : "none"
                }
              />
              <Text
                fontSize="16px"
                fontWeight="400"
                color={location.pathname === "/support-desk" ? "white" : "#223E58"}>
                Support Desk
              </Text>
            </Flex>
          </Link>
        </Box>
      </Flex>
    </Box>
  );
};
