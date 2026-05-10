import { useEffect, useState } from "react";
import { Box, Flex, Image, Text } from "@chakra-ui/react";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { usePersonnelStore } from "../../store/personnelStore";
import { useAuthStore } from "../../store/authStore";
import circleArrow from "../../assets/icons/circle-arrow.svg";

export interface SelectedWorkstation {
  id: string;
  name: string;
}

interface SelectDateProps {
  selectedWorkstations: SelectedWorkstation[];
  /** Controlled: workstation id -> assigned staff user id (empty string = none). */
  assignedStaff: Record<string, string>;
  onAssignedStaffChange: (assignedStaff: Record<string, string>) => void;
  /** Per-workstation start and end (due) dates. Key = workstation id. */
  workstationDates: Record<string, { startDate: string; endDate: string }>;
  onWorkstationDatesChange: (
    dates: Record<string, { startDate: string; endDate: string }>,
  ) => void;
  projectStartDate: string;
  projectEndDate: string;
  /** When true, only show timeline (start/due dates). Same layout as create project, no staff section. */
  timelineOnly?: boolean;
  /**
   * When true: staff is optional and the list includes "None" (create project uses this for all flows).
   */
  staffOptional?: boolean;
}

export const SelectDate = ({
  selectedWorkstations,
  assignedStaff,
  onAssignedStaffChange,
  workstationDates,
  onWorkstationDatesChange,
  projectStartDate,
  projectEndDate,
  timelineOnly = false,
  staffOptional = false,
}: SelectDateProps) => {
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const { personnels, fetchPersonnels } = usePersonnelStore();
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (!timelineOnly && token && personnels.length === 0) {
      void fetchPersonnels(token);
    }
  }, [timelineOnly, fetchPersonnels, token, personnels.length]);

  /** Staff already assigned to this workstation in Personnel page. */
  const getPersonnelOptionsForWorkstation = (workstationName: string) => {
    const fromPersonnel = personnels
      .filter((p) =>
        (p.workstations ?? []).some(
          (w) =>
            w.trim().toLowerCase() === workstationName.trim().toLowerCase(),
        ),
      )
      .map((p) => ({ label: p.name, value: p.id }));
    if (staffOptional) {
      return [{ label: "None", value: "" }, ...fromPersonnel];
    }
    return fromPersonnel;
  };

  if (selectedWorkstations.length === 0) {
    return (
      <Text color="#4A5565" fontSize="14px">
        No workstations selected. Go back to Step 2 and select at least one
        workstation.
      </Text>
    );
  }

  return (
    <Box>
      {selectedWorkstations.map((ws) => {
        const staffOptions = getPersonnelOptionsForWorkstation(ws.name);
        /** Design flow: no dropdown choices at all. */
        const noStaffAvailable = !staffOptional && staffOptions.length === 0;
        /** Optional flow: only the synthetic "None" row — no one from Personnel yet. */
        const optionalOnlyNone =
          staffOptional &&
          staffOptions.length === 1 &&
          staffOptions[0]?.value === "";

        return (
          <Box
            key={ws.id}
            borderBottom={`${open[ws.id] ? "none" : "1px solid #E7EBF0"}`}
            my={3}>
            {/* <Text color="#102A3C" fontSize="18px" fontWeight={600}>
              Workstations
            </Text> */}

            {!open[ws.id] && (
              <Flex
                cursor="pointer"
                py={3}
                alignItems="center"
                justifyContent="space-between"
                w="100%"
                textAlign="left"
                bg="transparent"
                // _hover={{ bg: "rgba(0,0,0,0.02)" }}
                onClick={() =>
                  setOpen((prev) => ({
                    ...prev,
                    [ws.id]: !prev[ws.id],
                  }))
                }>
                <Text color="#20252C" fontWeight={500} py={4}>
                  {ws.name}
                </Text>
                <Image
                  alignContent={"self-end"}
                  src={circleArrow}
                  alt="Toggle workstation details"
                  transform={open[ws.id] ? "rotate(0deg)" : "rotate(180deg)"}
                  transition="transform 0.2s"
                />
              </Flex>
            )}
            {open[ws.id] && (
              <Box p={4} border="1px solid #E7EBF0" borderRadius="12px">
                <Flex
                  cursor="pointer"
                  py={3}
                  alignItems="center"
                  justifyContent="space-between"
                  w="100%"
                  textAlign="left"
                  bg="transparent"
                  // _hover={{ bg: "rgba(0,0,0,0.02)" }}
                  onClick={() =>
                    setOpen((prev) => ({
                      ...prev,
                      [ws.id]: !prev[ws.id],
                    }))
                  }>
                  <Text color="#20252C" fontSize="14px" py={4}>
                    {ws.name}
                  </Text>
                  <Image
                    alignContent={"self-end"}
                    src={circleArrow}
                    alt="Toggle workstation details"
                    transform={open[ws.id] ? "rotate(0deg)" : "rotate(180deg)"}
                    transition="transform 0.2s"
                  />
                </Flex>
                <Flex gap={4} flexWrap="wrap" mb={4}>
                  <Box flex="1" minW="140px">
                    <Text color="#102A3C" mb={2} fontWeight={500}>
                      Select Start Date
                    </Text>
                    <Meta4ERPInputField
                      border="1px solid #B5C0CF"
                      bg="#F3F5F8"
                      type="date"
                      min={projectStartDate || undefined}
                      max={
                        workstationDates[ws.id]?.endDate ||
                        projectEndDate ||
                        undefined
                      }
                      value={workstationDates[ws.id]?.startDate ?? ""}
                      onChange={(e) =>
                        onWorkstationDatesChange({
                          ...workstationDates,
                          [ws.id]: {
                            startDate: e.target.value,
                            endDate: workstationDates[ws.id]?.endDate ?? "",
                          },
                        })
                      }
                    />
                  </Box>
                  <Box flex="1" minW="140px">
                    <Text mb={2} fontWeight={500} color="#102A3C">
                      Select End Date
                    </Text>
                    <Meta4ERPInputField
                      border="1px solid #B5C0CF"
                      bg="#F3F5F8"
                      type="date"
                      value={workstationDates[ws.id]?.endDate ?? ""}
                      min={workstationDates[ws.id]?.startDate || undefined}
                      max={projectEndDate || undefined}
                      onChange={(e) =>
                        onWorkstationDatesChange({
                          ...workstationDates,
                          [ws.id]: {
                            startDate: workstationDates[ws.id]?.startDate ?? "",
                            endDate: e.target.value,
                          },
                        })
                      }
                    />
                  </Box>
                </Flex>

                {!timelineOnly && (
                  <Box mt={4}>
                    <Meta4ERPSelect
                      border="1px solid #B5C0CF"
                      bg="#F3F5F8"
                      label={
                        staffOptional ? "Owner(optional)" : "Owner (required)"
                      }
                      color="#F3F5F8"
                      placeholder={
                        staffOptional ? "No staff assigned" : "Select staff"
                      }
                      options={staffOptions}
                      value={assignedStaff[ws.id] ?? ""}
                      zIndex={10001}
                      onChange={(v) =>
                        onAssignedStaffChange({
                          ...assignedStaff,
                          [ws.id]: Array.isArray(v)
                            ? String(v[0] ?? "")
                            : String(v ?? ""),
                        })
                      }
                    />
                    {noStaffAvailable ? (
                      <Text fontSize="11px" color="orange.600" mt={1}>
                        No staff assigned to this workstation yet. Assign staff
                        in Personnel first.
                      </Text>
                    ) : optionalOnlyNone ? (
                      <Text fontSize="11px" color="#718096" mt={1}>
                        No one linked to this workstation in Personnel yet —
                        leave as None or add people in Personnel, then refresh.
                      </Text>
                    ) : staffOptional ? (
                      <Text fontSize="11px" color="#718096" mt={1}>
                        Optional. Choose None or someone already assigned to
                        this workstation in Personnel.
                      </Text>
                    ) : (
                      <Text fontSize="11px" color="#718096" mt={1}>
                        Only staff assigned to this workstation (in Personnel)
                        are shown.
                      </Text>
                    )}
                  </Box>
                )}
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
};
