import { useState, useCallback, useRef } from 'react';
import { OAuthPopupManager } from '../lib/oauthPopup';
import { shopsApi } from '../lib/api';

interface UseShopeeOAuthReturn {
  startOAuth: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
  isMockMode: boolean;
  clearError: () => void;
}

export function useShopeeOAuth(onSuccess: () => void): UseShopeeOAuthReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMockMode] = useState(
    import.meta.env.VITE_ENABLE_MOCK_OAUTH === 'true'
  );
  const popupManagerRef = useRef<OAuthPopupManager | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const startOAuth = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Get OAuth URL from backend
      const { url, isMockMode: backendMockMode } = await shopsApi.getOAuthUrl();

      // If mock mode, directly call mock endpoint
      if (backendMockMode) {
        console.log('Mock OAuth mode - creating test shop');
        await shopsApi.mockOAuthConnect();
        onSuccess();
        setIsLoading(false);
        return;
      }

      // Real OAuth - open popup
      if (!popupManagerRef.current) {
        popupManagerRef.current = new OAuthPopupManager();
      }

      popupManagerRef.current.openPopup({
        url,
        onSuccess: (data) => {
          console.log('OAuth success:', data);
          onSuccess();
          setIsLoading(false);
        },
        onError: (errorMsg) => {
          console.error('OAuth error:', errorMsg);
          setError(errorMsg);
          setIsLoading(false);
        },
        onClose: () => {
          // User closed popup manually - just stop loading, no error
          setIsLoading(false);
        },
      });
    } catch (err: any) {
      console.error('Failed to start OAuth:', err);
      setError(err.message || 'Failed to connect shop. Please try again.');
      setIsLoading(false);
    }
  }, [onSuccess]);

  return {
    startOAuth,
    isLoading,
    error,
    isMockMode,
    clearError,
  };
}
