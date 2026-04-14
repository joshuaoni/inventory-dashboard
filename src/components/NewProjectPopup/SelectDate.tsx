import { useEffect, useState } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { Meta4ERPInputField } from "../ui/Meta4ERPInputField";
import { Meta4ERPSelect } from "../ui/Meta4ERPSelect";
import { usePersonnelStore } from "../../store/personnelStore";
import { useAuthStore } from "../../store/authStore";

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
  /** When true (e.g. create project): both station start and due dates are required — validation in parent. */
  datesRequired?: boolean;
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
  datesRequired = false,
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
      <Text fontWeight={600} fontSize="16px" color="#111723" mb={3}>
        Workflow Timeline
      </Text>
      {datesRequired && (
        <Text fontSize="13px" color="#4A5565" mb={2}>
          {staffOptional
            ? "Start Date and End Date are required for each workstation. Staff assignment is optional."
            : "Start Date, End Date, and staff assignment are required for each workstation."}
        </Text>
      )}
      {(projectStartDate || projectEndDate) && (
        <Text fontSize="13px" color="#4A5565" mb={3}>
          {`Project timeline (reference): ${projectStartDate || "—"} to ${projectEndDate || "—"}. Each workstation's end date must be on or after that station's start date.`}
        </Text>
      )}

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
          <Box key={ws.id} borderBottom="1px solid #D1D5DC" my={3}>
            <Flex
              cursor="pointer"
              py={3}
              alignItems="center"
              justifyContent="space-between"
              w="100%"
              textAlign="left"
              bg="transparent"
              _hover={{ bg: "rgba(0,0,0,0.02)" }}
              onClick={() =>
                setOpen((prev) => ({
                  ...prev,
                  [ws.id]: !prev[ws.id],
                }))
              }>
              <Text color="#20252C" fontSize="14px">
                {ws.name}
              </Text>
              <Text fontSize="12px" color="#2C3747">
                {open[ws.id] ? "−" : "+"}
              </Text>
            </Flex>
            {open[ws.id] && (
              <Box pt={3} pb={4} px={2}>
                <Flex gap={4} flexWrap="wrap" mb={4}>
                  <Box flex="1" minW="140px">
                    <Text fontSize="12px" color="#2C3747" mb={1}>
                      Start Date{datesRequired ? " (required)" : ""}
                    </Text>
                    <Meta4ERPInputField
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
                    <Text fontSize="12px" color="#2C3747" mb={1}>
                      End Date{datesRequired ? " (required)" : ""}
                    </Text>
                    <Meta4ERPInputField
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
                      label={
                        staffOptional
                          ? "Assigned staff (optional)"
                          : "Assigned staff (required)"
                      }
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
