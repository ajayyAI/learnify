import { REVIEW_KEYS } from '@/constants/queries';
import { getAllReviews } from '@/services/review-service';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { ReviewsContent } from './_components/reviews-content';

/**
 * Admin Reviews Page
 * Server component with prefetched data for optimal performance
 */
export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    size?: string;
    courseId?: string;
    isVisible?: string;
  }>;
}) {
  const queryClient = getQueryClient();
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';
  const authHeaders = cookie ? { cookie } : undefined;

  // Parse pagination and filters from URL
  const params = await searchParams;
  const page = params.page ? Number.parseInt(params.page, 10) : 1;
  const size = params.size ? Number.parseInt(params.size, 10) : 10;
  const skip = (page - 1) * size;
  const courseId = params.courseId;
  const isVisible = params.isVisible ? params.isVisible === 'true' : undefined;

  // Prefetch reviews data with authentication headers
  await queryClient.prefetchQuery({
    queryKey: REVIEW_KEYS.admin.list({
      skip,
      take: size,
      courseId,
      isVisible,
    }),
    queryFn: async () => {
      const response = await getAllReviews(
        { skip, take: size, courseId, isVisible },
        authHeaders
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch reviews');
      }
      return response.data;
    },
  });

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <ReviewsContent
        initialPage={page}
        initialSize={size}
        initialCourseId={courseId}
        initialIsVisible={isVisible}
      />
    </HydrationBoundary>
  );
}
