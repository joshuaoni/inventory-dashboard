import { useState } from 'react';
import { Box, Text, Textarea, Input, Flex } from '@chakra-ui/react';

export const BugReportButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = () => {
    if (!description.trim()) {
      setIsOpen(false);
      return;
    }

    const subject = 'Bug report from Meta4 ERP';
    const bodyLines = [
      'Bug description:',
      description.trim(),
      '',
      email.trim() ? `Reporter email: ${email.trim()}` : '',
    ].filter(Boolean);

    const body = encodeURIComponent(bodyLines.join('\n'));
    const mailtoLink = `mailto:dev@createyourmeta-iv.com?subject=${encodeURIComponent(
      subject
    )}&body=${body}`;

    window.location.href = mailtoLink;
    setIsOpen(false);
    setDescription('');
    setEmail('');
  };

  return (
    <>
      {/* Floating button bottom-right */}
      <Box
        position="fixed"
        bottom="24px"
        right="24px"
        zIndex={1400}
        onClick={() => setIsOpen(true)}
        cursor="pointer"
        bg="#1447E6"
        color="white"
        borderRadius="999px"
        px={4}
        py={2}
        boxShadow="0 4px 12px rgba(0,0,0,0.15)"
        _hover={{ bg: '#1238b4' }}
      >
        <Text fontSize="14px" fontWeight={500}>
          Report a bug
        </Text>
      </Box>

      {/* Tiny bug form */}
      {isOpen && (
        <Box
          position="fixed"
          bottom="72px"
          right="24px"
          zIndex={1400}
          bg="white"
          border="1px solid #D1D5DC"
          borderRadius="12px"
          p={4}
          width="320px"
          boxShadow="0 8px 24px rgba(15,23,42,0.18)"
        >
          <Flex justifyContent="space-between" alignItems="center" mb={2}>
            <Text fontSize="14px" fontWeight={500} color="#111723">
              Report a bug
            </Text>
            <Text
              as="button"
              onClick={() => setIsOpen(false)}
              fontSize="14px"
              color="#718096"
            >
              ✕
            </Text>
          </Flex>
          <Text fontSize="12px" color="#718096" mb={2}>
            Tell us what went wrong. This will open your email app and send a mail to
            dev@createyourmeta-iv.com.
          </Text>
          <Textarea
            placeholder="Describe the bug you experienced"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            size="sm"
            mb={3}
            color="#111723"
          />
          <Input
            placeholder="Your email (optional)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            size="sm"
            mb={3}
            color="#111723"
          />
          <Flex justifyContent="flex-end" gap={2}>
            <Text
              as="button"
              fontSize="13px"
              color="#4A5565"
              onClick={() => setIsOpen(false)}
            >
              Cancel
            </Text>
            <Box
              as="button"
              px={3}
              py={1}
              borderRadius="6px"
              bg="#1447E6"
              color="white"
              fontSize="13px"
              fontWeight={500}
              _hover={{ bg: '#1238b4' }}
              onClick={handleSubmit}
            >
              Send
            </Box>
          </Flex>
        </Box>
      )}
    </>
  );
};

