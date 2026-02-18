import { useState, useRef, useEffect } from 'react';
import { Box, Text, Image, Flex, Portal } from '@chakra-ui/react';
import { type Personnel, usePersonnelStore } from '../../store/personnelStore';
import deleteIcon from '../../assets/icons/delete.svg';
import updateRoleIcon from '../../assets/icons/user-update.svg';
import reassignIcon from '../../assets/icons/reassign.svg';

interface PersonnelActionsMenuProps {
  personnel: Personnel;
  trigger: React.ReactNode;
}

export const PersonnelActionsMenu = ({
  personnel,
  trigger,
}: PersonnelActionsMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    right: number;
  } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const { openDeletePopup, openUpdateRolePopup, openAssignWorkstationPopup, openAssignTeamLeadPopup } =
    usePersonnelStore();

  const handleDelete = () => {
    openDeletePopup(personnel);
    setIsOpen(false);
  };

  const handleUpdateRole = () => {
    openUpdateRolePopup(personnel);
    setIsOpen(false);
  };

  const handleReassignWorkstation = () => {
    openAssignWorkstationPopup(personnel);
    setIsOpen(false);
  };

  const handleAssignTeamLead = () => {
    openAssignTeamLeadPopup(personnel);
    setIsOpen(false);
  };

  // Calculate menu position when opening
  useEffect(() => {
    if (isOpen && triggerRef.current) {
      const triggerRect = triggerRef.current.getBoundingClientRect();
      const menuHeight = 200; // Approximate menu height
      const spaceBelow = window.innerHeight - triggerRect.bottom;
      const spaceAbove = triggerRect.top;

      // Check if we should show menu above or below
      const showAbove = spaceBelow < menuHeight && spaceAbove > spaceBelow;

      setMenuPosition({
        top: showAbove
          ? triggerRect.top - menuHeight - 4
          : triggerRect.bottom + 4,
        right: window.innerWidth - triggerRect.right,
      });
    }
  }, [isOpen]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        triggerRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setMenuPosition(null);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen]);

  return (
    <Box position="relative" display="inline-block">
      <Box
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        display="inline-block"
      >
        {trigger}
      </Box>

      {isOpen && menuPosition && (
        <Portal>
          <Box
            ref={menuRef}
            w="186px"
            position="fixed"
            top={`${menuPosition.top}px`}
            right={`${menuPosition.right}px`}
            zIndex={1000}
            bg="white"
            borderRadius="8px"
            border="1px solid #E5E5E5"
            boxShadow="0px 4px 12px rgba(0, 0, 0, 0.1)"
            minWidth="200px"
            p={'8px'}
          >
            <Flex
              borderRadius="8px"
              gap={3}
              px={'16px'}
              py={'12px'}
              cursor="pointer"
              color={hoveredItem === 'delete' ? 'white' : '#111723'}
              bg={hoveredItem === 'delete' ? '#111723' : 'transparent'}
              onMouseEnter={() => setHoveredItem('delete')}
              onMouseLeave={() => setHoveredItem(null)}
              onClick={handleDelete}
              transition="all 0.2s"
            >
              <Box transition="filter 0.2s">
                <Image
                  src={deleteIcon}
                  alt="delete"
                  w={4}
                  h={4}
                  style={{
                    filter:
                      hoveredItem === 'delete'
                        ? 'brightness(0) invert(1)'
                        : 'brightness(0)',
                    transition: 'filter 0.2s',
                  }}
                />
              </Box>
              <Text fontSize="14px" color="inherit">
                Delete personnel
              </Text>
            </Flex>

            <Flex
              gap={3}
              px={'16px'}
              py={'12px'}
              borderRadius="8px"
              cursor="pointer"
              color={hoveredItem === 'update' ? 'white' : '#111723'}
              bg={hoveredItem === 'update' ? '#111723' : 'transparent'}
              onMouseEnter={() => setHoveredItem('update')}
              onMouseLeave={() => setHoveredItem(null)}
              onClick={handleUpdateRole}
              transition="all 0.2s"
            >
              <Box transition="filter 0.2s">
                <Image
                  src={updateRoleIcon}
                  alt="update role"
                  w={4}
                  h={4}
                  style={{
                    filter:
                      hoveredItem === 'update'
                        ? 'brightness(0) invert(1)'
                        : 'brightness(0)',
                    transition: 'filter 0.2s',
                  }}
                />
              </Box>
              <Text fontSize="14px" color="inherit">
                Update Role
              </Text>
            </Flex>

            <Flex
              gap={3}
              px={'16px'}
              py={'12px'}
              borderRadius="8px"
              cursor="pointer"
              color={hoveredItem === 'reassign' ? 'white' : '#111723'}
              bg={hoveredItem === 'reassign' ? '#111723' : 'transparent'}
              onMouseEnter={() => setHoveredItem('reassign')}
              onMouseLeave={() => setHoveredItem(null)}
              onClick={handleReassignWorkstation}
              transition="all 0.2s"
            >
              <Box transition="filter 0.2s">
                <Image
                  src={reassignIcon}
                  alt="reassign workstation"
                  w={4}
                  h={4}
                  style={{
                    filter:
                      hoveredItem === 'reassign'
                        ? 'brightness(0) invert(1)'
                        : 'brightness(0)',
                    transition: 'filter 0.2s',
                  }}
                />
              </Box>
              <Text fontSize="14px" color="inherit">
                Reassign Workstation
              </Text>
            </Flex>

            <Flex
              gap={3}
              px={'16px'}
              py={'12px'}
              borderRadius="8px"
              cursor="pointer"
              color={hoveredItem === 'assignTeamLead' ? 'white' : '#111723'}
              bg={hoveredItem === 'assignTeamLead' ? '#111723' : 'transparent'}
              onMouseEnter={() => setHoveredItem('assignTeamLead')}
              onMouseLeave={() => setHoveredItem(null)}
              onClick={handleAssignTeamLead}
              transition="all 0.2s"
            >
              <Box transition="filter 0.2s">
                <Image
                  src={reassignIcon}
                  alt="assign team lead"
                  w={4}
                  h={4}
                  style={{
                    filter:
                      hoveredItem === 'assignTeamLead'
                        ? 'brightness(0) invert(1)'
                        : 'brightness(0)',
                    transition: 'filter 0.2s',
                  }}
                />
              </Box>
              <Text fontSize="14px" color="inherit">
                Assign Team Lead
              </Text>
            </Flex>
          </Box>
        </Portal>
      )}
    </Box>
  );
};
