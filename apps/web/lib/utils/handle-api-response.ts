import { toast } from '@learnify/design-system/components/ui/sonner';
import type { ApiResponse } from '@learnify/types';

interface HandleApiResponseOptions {
  onSuccess?: () => void;
  successMessage?: string;
  onError?: (error: NonNullable<ApiResponse<unknown>['error']>) => void;
}

export function handleApiResponse<T>(
  response: ApiResponse<T> | undefined,
  options?: HandleApiResponseOptions
): boolean {
  if (!response?.success) {
    if (response?.error) {
      if (
        Array.isArray(response.error.errors) &&
        response.error.errors.length > 0
      ) {
        toast.error(response.error.errors[0].message);
      } else {
        toast.error(response.error.message);
      }
      options?.onError?.(response.error);
    } else {
      toast.error(
        response?.error?.message ||
          'An unexpected error occurred. Please try again.'
      );
    }
    return false;
  }

  if (options?.successMessage) {
    toast.success(options.successMessage);
  }

  options?.onSuccess?.();
  return true;
}
