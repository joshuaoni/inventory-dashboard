import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';

interface AuthInitializerProps {
  children: React.ReactNode;
}

export const AuthInitializer = ({ children }: AuthInitializerProps) => {
  const { fetchCurrentUser, currentUserProfile, isLoadingProfile } = useAuthStore();
  const token = useAuthStore((s) => s.token);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initializeAuth = async () => {
      // Check if we already have a profile
      if (currentUserProfile) {
        setIsInitialized(true);
        return;
      }

      // Try to restore from localStorage first
      const storedToken = localStorage.getItem('authToken');
      if (storedToken) {
        try {
          await fetchCurrentUser(storedToken);
        } catch (error) {
          console.error('Failed to restore session:', error);
          // Clear invalid token
          localStorage.removeItem('authToken');
        }
      } else if (token) {
        try {
          await fetchCurrentUser(token);
        } catch (error) {
          console.error('Failed to fetch user with token:', error);
        }
      }

      setIsInitialized(true);
    };

    initializeAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  // Show loading state while initializing
  if (!isInitialized || isLoadingProfile) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          color: '#4A5565',
        }}
      >
        Loading...
      </div>
    );
  }

  return <>{children}</>;
};
