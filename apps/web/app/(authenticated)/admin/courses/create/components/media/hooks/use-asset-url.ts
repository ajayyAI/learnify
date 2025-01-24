import {
  AssetStatus,
  type AssetUrlResponseDto,
} from '@/app/actions/course/types';
import { getAssetUrl } from '@/app/actions/course/upload-media';
import { useEffect, useRef, useState } from 'react';

const POLLING_INTERVAL = 5000; // 5 seconds
const MAX_POLLING_ATTEMPTS = 60; // 5 minutes (60 * 5000ms = 5 minutes)

interface AssetUrlState {
  url: string;
  isLoading: boolean;
  error: string | null;
  isProcessing: boolean;
  tokens?: MuxTokens;
}

export interface MuxTokenResponse {
  token: string;
  exp: number;
}

export interface MuxTokens {
  playback: MuxTokenResponse;
  thumbnail: MuxTokenResponse;
}

const initialState: AssetUrlState = {
  url: '',
  isLoading: false,
  error: null,
  isProcessing: false,
  tokens: undefined,
};

export function useAssetUrl(assetId?: string, type?: 'video' | 'image') {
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

          case AssetStatus.READY:
            setState((prev) => ({
              ...prev,
              url: assetUrl,
              tokens,
              isProcessing: false,
              isLoading: false,
            }));
            break;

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
