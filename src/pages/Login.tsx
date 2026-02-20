import { Box, Text, Image, Flex, Checkbox } from '@chakra-ui/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import meta4logo from '../assets/meta4.png';
import messageIcon from '../assets/icons/message-icon.svg';
import passwordIcon from '../assets/icons/password-icon.svg';
import { Meta4ERPButton } from '../components/ui/Meta4ERPButton';
import { Meta4ERPInputField } from '../components/ui/Meta4ERPInputField';
import { useAuthStore } from '../store/authStore';

export const Login = () => {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const fetchCurrentUser = useAuthStore((s) => s.fetchCurrentUser);
  const clearError = useAuthStore((s) => s.clearError);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [validationError, setValidationError] = useState<string | null>(null);

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    if (validationError) setValidationError(null);
    if (error) clearError();
  };

  const handleCheckboxChange = (details: { checked?: boolean | 'indeterminate' }) => {
    setFormData((prev) => ({ ...prev, rememberMe: details.checked === true }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    // Validation
    if (!formData.email.trim()) {
      setValidationError('Email is required');
      return;
    }
    if (!formData.password) {
      setValidationError('Password is required');
      return;
    }

    try {
      const result = await login({
        email: formData.email.trim(),
        password: formData.password,
      });

      await fetchCurrentUser(result.token ?? undefined);
      const profile = useAuthStore.getState().currentUserProfile;
      // Admin/manager → workstations; staff → their workstation or no-workstation
      if (profile?.role === 'STAFF') {
        const stations = profile.stations || [];
        if (stations.length > 0) {
          navigate(`/workstation/${stations[0]._id}`);
        } else {
          navigate('/staff/no-workstation');
        }
      } else {
        navigate('/workstations');
      }
    } catch (err) {
      console.error('Login error:', err);
    }
  };

  return (
    <Box
      bg="#E9E9FF"
      minH="100vh"
      w="100vw"
      display="flex"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      px={{ base: 4, md: 0 }}
    >
      <Box w="100%" maxW="500px">
        <Image src={meta4logo} alt="Meta4 Logo" w={32} h={6} my={4} />
        <Text color="#111723" fontSize="22px">
          Welcome to Meta-IV ERP Solutions
        </Text>

        <Text color="#4F4F4F">Sign into your account </Text>

        <form onSubmit={handleSubmit}>
          <Box color="black" mt={5} spaceY={7}>
            <Meta4ERPInputField
              label="Email"
              type="email"
              placeholder="Enter your work email"
              icon={messageIcon}
              iconAlt="message icon"
              value={formData.email}
              onChange={handleChange('email')}
            />

            <Meta4ERPInputField
              label="Password"
              type="password"
              placeholder="Password"
              icon={passwordIcon}
              iconAlt="password icon"
              value={formData.password}
              onChange={handleChange('password')}
            />
          </Box>

          {(error || validationError) && (
            <Text color="red.500" fontSize="sm" mt={2}>
              {validationError || error}
            </Text>
          )}

          <Flex
            my={5}
            color="#484747"
            justifyContent="space-between"
            alignItems="center"
          >
            <Checkbox.Root
              checked={formData.rememberMe}
              onCheckedChange={handleCheckboxChange}
            >
              <Checkbox.HiddenInput />
              <Checkbox.Control />
              <Checkbox.Label fontSize={'16px'}>Remember me</Checkbox.Label>
            </Checkbox.Root>

            <Text
              textDecoration="underline"
              cursor="pointer"
              onClick={() => navigate('/forgot-password')}
            >
              Forgot password?
            </Text>
          </Flex>
          <Meta4ERPButton
            type="submit"
            loading={isLoading}
            loadingText="Signing In..."
            disabled={isLoading}
            width="100%"
          >
            Sign In
          </Meta4ERPButton>
        </form>
        <Text
          textDecoration="underline"
          my={4}
          color="#111723"
          textAlign={'center'}
          cursor="pointer"
          onClick={() => navigate('/register')}
        >
          Don't have an account?{' '}
          <span style={{ fontWeight: 600 }}>Sign up</span>
        </Text>
      </Box>
    </Box>
  );
};
