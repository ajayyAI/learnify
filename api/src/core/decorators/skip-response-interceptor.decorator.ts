import { SetMetadata } from '@nestjs/common';

/**
 * Decorator to skip the API response interceptor
 * Use this for endpoints that need to return raw data like files
 */
export const SKIP_RESPONSE_INTERCEPTOR_KEY = 'skipResponseInterceptor';
export const SkipResponseInterceptor = () =>
  SetMetadata(SKIP_RESPONSE_INTERCEPTOR_KEY, true);
