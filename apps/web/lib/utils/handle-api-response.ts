import { toast } from '@learnify/design-system/components/ui/sonner';
import type { ApiResponse } from '@learnify/types';

interface HandleApiResponseOptions {
  onSuccess?: () => void;
  successMessage?: string;
}

export function handleApiResponse<T extends { message: string }>(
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
    } else {
      toast.error(
        response?.error?.message ||
          'An unexpected error occurred. Please try again.'
      );
    }
    return false;
  }

  if (options?.successMessage) {
    toast.success(response.data?.message || options.successMessage);
  }

  options?.onSuccess?.();
  return true;
}
