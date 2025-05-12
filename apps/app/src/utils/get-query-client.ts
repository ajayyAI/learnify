import { QueryClient, isServer } from '@tanstack/react-query';

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Data is “fresh” for 5 minutes
        staleTime: 5 * 60 * 1000,
        // Garbage collect inactive queries after 10 minutes
        gcTime: 10 * 60 * 1000,
        // Only retry once on failure
        retry: 1,
        // Don’t refetch on window focus or mount
        refetchOnWindowFocus: false,
        refetchOnMount: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
  if (isServer) {
    // Always create a new client on the server
    return createQueryClient();
  }
  // Reuse in the browser
  if (!browserQueryClient) {
    browserQueryClient = createQueryClient();
  }
  return browserQueryClient;
}
