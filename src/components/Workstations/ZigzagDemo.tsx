import { Box, Flex, Text } from '@chakra-ui/react';

interface DemoItem {
  id: string;
  name: string;
  order: number;
}

const DemoBox = ({ label }: { label: string }) => (
  <Box
    border="1px solid #E4E7EC"
    borderRadius="xl"
    bg="white"
    px={6}
    py={4}
    minW="160px"
    textAlign="center"
    boxShadow="sm"
  >
    <Text fontWeight={600} color="#111723">
      {label}
    </Text>
  </Box>
);

export const WorkstationsZigzagDemo = () => {
  // Sample data: 20 workstations with names and chronological order
  const items: DemoItem[] = Array.from({ length: 20 }, (_, index) => ({
    id: `ws-${index + 1}`,
    name: `Workstation ${index + 1}`,
    order: index + 1,
  }));

  const rowSize = 4;
  const rows: DemoItem[][] = [];
  for (let i = 0; i < items.length; i += rowSize) {
    rows.push(items.slice(i, i + rowSize));
  }

  return (
    <Box w="1100px" mx="auto" mt={8}>
      {rows.map((row, rowIndex) => {
        const isEvenRow = rowIndex % 2 === 0; // 0-based
        // Even rows: left → right
        // Odd rows: right ← left
        const orderedRow = isEvenRow ? row : [...row].reverse();
        const horizontalArrow = isEvenRow ? '→' : '←';

        return (
          <Box key={rowIndex} mb={5}>
            {/* Row of boxes with arrows */}
            <Flex justifyContent="space-between" alignItems="center">
              {orderedRow.map((item, idx) => (
                <Flex key={item.id} alignItems="center">
                  <DemoBox label={item.name} />
                  {idx < orderedRow.length - 1 && (
                    <Flex
                      alignItems="center"
                      justifyContent="center"
                      mx={6}
                      minW="48px"
                    >
                      <Text fontSize="24px" color="#A0AEC0">
                        {horizontalArrow}
                      </Text>
                    </Flex>
                  )}
                </Flex>
              ))}
            </Flex>

            {/* Down arrow between rows */}
            {rowIndex < rows.length - 1 && (
              <Flex
                justifyContent={isEvenRow ? 'flex-end' : 'flex-start'}
                mt={3}
                mb={2}
                pr={isEvenRow ? 6 : 0}
                pl={!isEvenRow ? 6 : 0}
              >
                <Text fontSize="24px" color="#A0AEC0">
                  ↓
                </Text>
              </Flex>
            )}
          </Box>
        );
      })}
    </Box>
  );
};


