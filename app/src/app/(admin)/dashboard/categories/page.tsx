import { getAllCategories } from '@/services/category-service';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { CategoriesContent } from './_components/categories-content';

const CATEGORY_QUERY_KEY = ['admin', 'categories'];

/**
 * Admin Categories Page
 * Server component with prefetched data for optimal performance
 */
export default async function CategoriesPage() {
  const queryClient = getQueryClient();
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';
  const authHeaders = cookie ? { cookie } : undefined;

  // Prefetch categories data with authentication headers
  await queryClient.prefetchQuery({
    queryKey: CATEGORY_QUERY_KEY,
    queryFn: async () => {
      const response = await getAllCategories(undefined, authHeaders);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch categories');
      }
      return response.data.items;
    },
  });

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <CategoriesContent />
    </HydrationBoundary>
  );
}
