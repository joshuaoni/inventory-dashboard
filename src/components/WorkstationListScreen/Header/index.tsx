import { Flex } from '@chakra-ui/react';
import { BreadCrumb } from '../../ui/Breadcrumb';
import { Meta4ERPInputField } from '../../ui/Meta4ERPInputField';
import { SearchIcon } from '../../ui/icons/SearchIcon';

interface WorkstationListHeaderProps {
  search: string;
  onSearchChange: (value: string) => void;
  isMobile: boolean;
}

export function WorkstationListHeader({
  search,
  onSearchChange,
  isMobile,
}: WorkstationListHeaderProps) {
  return (
    <>
      <BreadCrumb segments={[{ label: 'Workstations' }]} />
      <Flex
        flexDirection={isMobile ? 'column' : 'row'}
        justifyContent="space-between"
        gap={4}
        mb={8}>
        <Meta4ERPInputField
          icon={SearchIcon}
          type="text"
          width={isMobile ? '100%' : '340px'}
          placeholder="Search for workstation"
          border="1px solid #D2D9E4"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </Flex>
    </>
  );
}
