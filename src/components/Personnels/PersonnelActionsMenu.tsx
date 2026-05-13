import { useState } from "react";
import { Image, Flex, Menu, Portal } from "@chakra-ui/react";
import { type Personnel, usePersonnelStore } from "../../store/personnelStore";
import deleteIcon from "../../assets/icons/delete.svg";
import userUpdateIcon from "../../assets/icons/user-add.svg";
import assignLeadIcon from "../../assets/icons/swap.svg";
import assignWorkstationIcon from "../../assets/icons/arrow-reload.svg";

interface PersonnelActionsMenuProps {
  personnel: Personnel;
  trigger: React.ReactNode;
}

interface MenuItemRowProps {
  icon: string;
  label: string;
  onClick: () => void;
}

const MenuItemRow = ({ icon, label, onClick }: MenuItemRowProps) => {
  const [hovered, setHovered] = useState(false);
  return (
    <Flex
      align="center"
      gap={3}
      px="16px"
      py="12px"
      borderRadius="8px"
      cursor="pointer"
      color={hovered ? "white" : "#111723"}
      bg={hovered ? "#111723" : "transparent"}
      transition="all 0.15s"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}>
      <Image
        src={icon}
        w={4}
        h={4}
        style={{
          filter: hovered ? "brightness(0) invert(1)" : "brightness(0)",
          transition: "filter 0.15s",
        }}
      />
      {label}
    </Flex>
  );
};

export const PersonnelActionsMenu = ({
  personnel,
  trigger,
}: PersonnelActionsMenuProps) => {
  const {
    openDeletePopup,
    openUpdateRolePopup,
    openAssignWorkstationPopup,
    openAssignTeamLeadPopup,
    openUnassignTeamLeadPopup,
  } = usePersonnelStore();
  const isTeamLead = !!personnel.isTeamLead;

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          style={{ background: "none", border: "none", padding: 0, cursor: "pointer", display: "inline-flex", alignItems: "center" }}>
          {trigger}
        </button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content
            bg="white"
            border="1px solid #E5E5E5"
            borderRadius="12px"
            boxShadow="0px 4px 12px rgba(0,0,0,0.1)"
            p="8px"
            minW="220px"
            zIndex={9999}
            css={{ "& [data-part='item']": { padding: 0, background: "transparent" } }}>
            <Menu.Item value="delete" asChild>
              <MenuItemRow icon={deleteIcon} label="Delete personnel" onClick={() => openDeletePopup(personnel)} />
            </Menu.Item>
            <Menu.Item value="update-role" asChild>
              <MenuItemRow icon={userUpdateIcon} label="Update Role" onClick={() => openUpdateRolePopup(personnel)} />
            </Menu.Item>
            <Menu.Item value="assign-workstation" asChild>
              <MenuItemRow icon={assignWorkstationIcon} label="Assign Workstation" onClick={() => openAssignWorkstationPopup(personnel)} />
            </Menu.Item>
            {!isTeamLead && (
              <Menu.Item value="assign-team-lead" asChild>
                <MenuItemRow icon={assignLeadIcon} label="Set as Team Lead" onClick={() => openAssignTeamLeadPopup(personnel)} />
              </Menu.Item>
            )}
            {isTeamLead && (
              <Menu.Item value="unassign-team-lead" asChild>
                <MenuItemRow icon={assignLeadIcon} label="Unassign Team Lead" onClick={() => openUnassignTeamLeadPopup(personnel)} />
              </Menu.Item>
            )}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};
