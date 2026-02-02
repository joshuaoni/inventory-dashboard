import { Box } from '@chakra-ui/react';

const STROKE = '#A0AEC0';
const STROKE_WIDTH = 1.5;

export const ArrowRight = () => (
  <Box flexShrink={0} w="28px" h="20px" display="flex" alignItems="center" justifyContent="center">
    <svg width="28" height="20" viewBox="0 0 28 20" fill="none">
      <line x1="0" y1="10" x2="16" y2="10" stroke={STROKE} strokeWidth={STROKE_WIDTH} />
      <path d="M16 4L24 10L16 16" stroke={STROKE} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  </Box>
);

export const ArrowLeft = () => (
  <Box flexShrink={0} w="28px" h="20px" display="flex" alignItems="center" justifyContent="center">
    <svg width="28" height="20" viewBox="0 0 28 20" fill="none">
      <line x1="28" y1="10" x2="12" y2="10" stroke={STROKE} strokeWidth={STROKE_WIDTH} />
      <path d="M12 4L4 10L12 16" stroke={STROKE} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  </Box>
);

export const ArrowDown = () => (
  <Box flexShrink={0} w="20px" h="24px" display="flex" alignItems="center" justifyContent="center">
    <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
      <line x1="10" y1="0" x2="10" y2="14" stroke={STROKE} strokeWidth={STROKE_WIDTH} />
      <path d="M4 14L10 22L16 14" stroke={STROKE} strokeWidth={STROKE_WIDTH} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  </Box>
);
