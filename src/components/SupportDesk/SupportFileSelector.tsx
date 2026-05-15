import { useRef, useState } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { Upload, X } from "lucide-react";

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

interface SupportFileSelectorProps {
  files: File[];
  onFilesChange: (files: File[]) => void;
  onClear: () => void;
  readOnly?: boolean;
}

export const SupportFileSelector = ({
  files,
  onFilesChange,
  onClear,
  readOnly = false,
}: SupportFileSelectorProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFiles = (fileList: FileList | File[]) => {
    const validFiles: File[] = [];
    let error: string | null = null;

    Array.from(fileList).forEach((file) => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        error = "Invalid file type. Only JPG, PNG, and WEBP are allowed.";
      } else if (file.size > MAX_FILE_SIZE) {
        error = "File too large. Max size is 20MB.";
      } else {
        validFiles.push(file);
      }
    });

    if (error) {
      setErrorMsg(error);
      setTimeout(() => setErrorMsg(null), 3000);
    }

    return validFiles;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const valid = validateFiles(e.target.files);
      onFilesChange([...files, ...valid]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      const valid = validateFiles(e.dataTransfer.files);
      onFilesChange([...files, ...valid]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleClearFiles = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClear();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <Box
      bg={isDragging ? "#EEF2FF" : "#F3F5F8"}
      border="2px dashed"
      borderColor={isDragging ? "#111723" : "#B5C0CF"}
      borderRadius="12px"
      p={6}
      position="relative"
      onDragOver={readOnly ? undefined : handleDragOver}
      onDragLeave={readOnly ? undefined : handleDragLeave}
      onDrop={readOnly ? undefined : handleDrop}
      _hover={readOnly ? {} : { borderColor: "#111723" }}
      transition="all 0.2s"
    >
      <input
        type="file"
        ref={fileInputRef}
        style={{ display: "none" }}
        multiple
        accept=".jpg,.jpeg,.png,.webp"
        onChange={handleFileChange}
      />
      <Flex justify="space-between" align="center" gap={4}>
        <Box flex="1">
          <Text
            fontSize="16px"
            fontWeight={500}
            color={errorMsg ? "#B91C1C" : "#3E5A6B"}
            mb={1}
            lineClamp={1}
          >
            {errorMsg ||
              (files.length > 0
                ? `${files.length} file(s) selected`
                : readOnly ? "No attachments available." : "Choose images or drag & drop it here.")}
          </Text>
          {!readOnly && (
            <Text fontSize="14px" color="#7890A2">
              JPG, JPEG, PNG and WEBP. Max 20 MB.
            </Text>
          )}
        </Box>
        {!readOnly && (
          <Flex gap={2} shrink={0}>
            {files.length > 0 && (
              <Flex
                as="button"
                bg="white"
                border="1px solid #B5C0CF"
                borderRadius="10px"
                p={2.5}
                align="center"
                justify="center"
                cursor="pointer"
                _hover={{ bg: "#FEE2E2", borderColor: "#EF4444" }}
                onClick={handleClearFiles}
                title="Clear selection"
              >
                <X size={18} color="#B91C1C" />
              </Flex>
            )}
            <Flex
              as="button"
              bg="#F8FAFC"
              border="1px solid #B5C0CF"
              borderRadius="10px"
              px={4}
              height="44px"
              align="center"
              gap={2}
              cursor="pointer"
              _hover={{ bg: "#FFFFFF" }}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={18} color="#111723" />
              <Text fontSize="14px" fontWeight={500} color="#111723">
                Upload
              </Text>
            </Flex>
          </Flex>
        )}
      </Flex>
    </Box>
  );
};
