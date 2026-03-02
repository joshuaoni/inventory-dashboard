import { Box, Flex, Text } from '@chakra-ui/react';

export interface StepperStep {
  label: string;
}

interface StepperProps {
  steps: StepperStep[];
  currentStep: number;
}

export const Stepper = ({ steps, currentStep }: StepperProps) => {
  const progress =
    steps.length > 1 ? Math.min(currentStep, steps.length - 1) / (steps.length - 1) : 0;

  return (
    <Box position="relative">
      {/* Base track */}
      <Box
        position="absolute"
        left={0}
        right={0}
        top="9px"
        transform="translateY(-50%)"
        h="8px"
        w="100%"
        bg="#F0F2F5"
        borderRadius="full"
        zIndex={0}
      />

      {/* Progress track (matches active circle color) */}
      <Box
        position="absolute"
        left={0}
        top="9px"
        transform="translateY(-50%)"
        h="8px"
        w={`${progress * 100}%`}
        bg="#091A23"
        borderRadius="full"
        zIndex={1}
      />

      <Flex justifyContent="space-between" position="relative" zIndex={2}>
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const isActiveOrCompleted = isCurrent || isCompleted;

          return (
            <Flex
              key={step.label ?? index}
              flexDirection="column"
              justifyContent="center"
              alignItems="center"
              gap={0}
            >
              <Box
                bg={isActiveOrCompleted ? '#091A23' : '#E4E7EC'}
                h="18px"
                w="18px"
                borderRadius="50%"
                display="flex"
                alignItems="center"
                justifyContent="center"
              >
                <Text
                  color={isActiveOrCompleted ? 'white' : '#4A5565'}
                  fontSize="12px"
                  fontWeight={600}
                >
                  {index + 1}
                </Text>
              </Box>
              <Text
                color={isActiveOrCompleted ? '#111723' : '#475367'}
                fontSize="12px"
                fontWeight={isCurrent ? 600 : 500}
              >
                {step.label}
              </Text>
            </Flex>
          );
        })}
      </Flex>
    </Box>
  );
};
