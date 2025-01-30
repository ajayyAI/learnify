import { getAssetUrl } from '@/app/(server)/actions/course/upload-media';
import {
  AssetStatus,
  type AssetUrlResponseDto,
  type AssetUrlState,
  type FileType,
} from '@learnify/types/src';
import { useEffect, useRef, useState } from 'react';

const POLLING_INTERVAL = 5000; // 5 seconds
const MAX_POLLING_ATTEMPTS = 60; // 5 minutes (60 * 5000ms = 5 minutes)

const initialState: AssetUrlState = {
  url: '',
  isLoading: false,
  error: null,
  isProcessing: false,
  tokens: undefined,
};

export function useAssetUrl(assetId?: string, type?: FileType) {
  const [state, setState] = useState<AssetUrlState>(initialState);
  const pollingAttemptsRef = useRef(0);
  const mountedRef = useRef(true);
  const pollingTimeoutRef = useRef<NodeJS.Timeout>();

  // Track component mount state
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
    async function fetchAssetUrl() {
      if (!assetId || !mountedRef.current) return;

      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));
        const response = await getAssetUrl(assetId);

        if (!mountedRef.current) return;

        if (!response.success) {
          setState((prev) => ({
            ...prev,
            error: response.error?.message || 'Failed to get asset URL',
            isLoading: false,
          }));
          return;
        }

        const {
          url: assetUrl,
          status,
          tokens,
        } = response.data as AssetUrlResponseDto;

        switch (status) {
          case AssetStatus.PROCESSING: {
            setState((prev) => ({
              ...prev,
              isProcessing: true,
              isLoading: false,
              // Keep the URL if we have it, even during processing
              url: type === 'video' ? assetUrl : prev.url,
              tokens: type === 'video' ? tokens : prev.tokens,
            }));

            // Only poll for videos and if we haven't exceeded max attempts
            if (
              type === 'video' &&
              pollingAttemptsRef.current < MAX_POLLING_ATTEMPTS
            ) {
              pollingAttemptsRef.current += 1;
              pollingTimeoutRef.current = setTimeout(
                fetchAssetUrl,
                POLLING_INTERVAL
              );
            } else if (pollingAttemptsRef.current >= MAX_POLLING_ATTEMPTS) {
              setState((prev) => ({
                ...prev,
                error: 'Video processing timeout exceeded',
                isProcessing: false,
              }));
            }
            break;
          }

          case AssetStatus.READY: {
            // Verify we have required data for videos
            if (type === 'video' && (!assetUrl || !tokens)) {
              setState((prev) => ({
                ...prev,
                error: 'Invalid video data received',
                isProcessing: false,
                isLoading: false,
              }));
              break;
            }

            setState((prev) => ({
              ...prev,
              url: assetUrl,
              tokens,
              isProcessing: false,
              isLoading: false,
            }));
            break;
          }

          case AssetStatus.FAILED:
            setState((prev) => ({
              ...prev,
              error: 'Asset processing failed',
              isProcessing: false,
              isLoading: false,
            }));
            break;

          default:
            setState((prev) => ({
              ...prev,
              error: `Unknown asset status: ${status}`,
              isProcessing: false,
              isLoading: false,
            }));
        }
      } catch (err) {
        if (!mountedRef.current) return;
        setState((prev) => ({
          ...prev,
          error: err instanceof Error ? err.message : 'Failed to get asset URL',
          isLoading: false,
        }));
      }
    }

    // Reset state and polling when assetId changes
    setState(initialState);
    pollingAttemptsRef.current = 0;

    if (pollingTimeoutRef.current) {
      clearTimeout(pollingTimeoutRef.current);
    }

    if (assetId) {
      fetchAssetUrl();
    }

    // Cleanup function
    return () => {
      if (pollingTimeoutRef.current) {
        clearTimeout(pollingTimeoutRef.current);
      }
    };
  }, [assetId, type]);

  return {
    ...state,
    setError: (error: string | null) =>
      setState((prev) => ({ ...prev, error })),
    setIsLoading: (isLoading: boolean) =>
      setState((prev) => ({ ...prev, isLoading })),
  };
}
