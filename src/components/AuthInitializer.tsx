import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { LoaderPreviewPage } from '../pages/LoaderPreviewPage';

interface AuthInitializerProps {
  children: React.ReactNode;
}

export const AuthInitializer = ({ children }: AuthInitializerProps) => {
  const { fetchCurrentUser, currentUserProfile, isLoadingProfile } = useAuthStore();

  useEffect(() => {
    if (currentUserProfile) return;

    const storedToken = localStorage.getItem('authToken');
    if (storedToken) {
      fetchCurrentUser(storedToken);
    }
  }, [fetchCurrentUser, currentUserProfile]);

  const showLoader = !currentUserProfile && isLoadingProfile;

  return (
    <>
      {children}
      {showLoader && <LoaderPreviewPage />}
    </>
  );
};
