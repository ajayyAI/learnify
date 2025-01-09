import { getAssetUrl } from '@/app/actions/course/upload-media';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CACHE_DURATION } from '../constants';
import type { AssetCache } from '../types';

const assetUrlCache: AssetCache = {};

export function useAssetUrl(assetId: string | undefined) {
  const [state, setState] = useState<{
    url?: string;
    isLoading: boolean;
    error: boolean;
  }>({
    url: undefined,
    isLoading: true,
    error: false,
  });

  const isMounted = useRef(true);
  const errorRef = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    errorRef.current = false;

    async function fetchUrl() {
      if (!assetId) {
        setState((prev) => ({ ...prev, isLoading: false }));
        return;
      }

      try {
        setState((prev) => ({ ...prev, isLoading: true, error: false }));

        // Check cache first
        const cached = assetUrlCache[assetId];
        if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
          setState((prev) => ({
            ...prev,
            url: cached.url,
            isLoading: false,
          }));
          return;
        }

        const response = await getAssetUrl(assetId);

        if (!isMounted.current) return;

        if (!response.success || !response.data) {
          toast.error('Failed to fetch asset URL', {
            description:
              response.error?.errors?.[0].message ||
              response.error?.message ||
              'Something went wrong',
          });
          if (!errorRef.current) {
            errorRef.current = true;
            setState((prev) => ({ ...prev, error: true }));
          }
          return;
        }

        // Cache the URL
        assetUrlCache[assetId] = {
          url: response.data.url,
          timestamp: Date.now(),
        };

        setState((prev) => ({
          ...prev,
          url: response.data?.url,
          isLoading: false,
        }));
      } catch (err) {
        if (!isMounted.current) return;
        console.error('Failed to fetch asset URL:', err);
        if (!errorRef.current) {
          errorRef.current = true;
          setState((prev) => ({ ...prev, error: true }));
        }
      } finally {
        if (isMounted.current) {
          setState((prev) => ({ ...prev, isLoading: false }));
        }
      }
    }

    fetchUrl();
    return () => {
      isMounted.current = false;
    };
  }, [assetId]);

  const setError = useCallback(() => {
    if (!errorRef.current) {
      errorRef.current = true;
      setState((prev) => ({ ...prev, error: true }));
    }
  }, []);

  const setIsLoading = useCallback((loading: boolean) => {
    setState((prev) => ({ ...prev, isLoading: loading }));
  }, []);

  return { ...state, setError, setIsLoading };
}
