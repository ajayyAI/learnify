import { COURSE_KEYS } from '@/constants/queries';
import { getAllCourses } from '@/services';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { CoursesContent } from './_components/courses-content';

/**
 * Admin Courses Page
 * Server component with prefetched data for optimal performance
 */
export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; size?: string }>;
}) {
  const queryClient = getQueryClient();
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';
  const authHeaders = cookie ? { cookie } : undefined;

  // Parse pagination from URL
  const params = await searchParams;
  const page = params.page ? Number.parseInt(params.page, 10) : 1;
  const size = params.size ? Number.parseInt(params.size, 10) : 10;
  const skip = (page - 1) * size;

  // Prefetch courses data with authentication headers and pagination
  await queryClient.prefetchQuery({
    queryKey: COURSE_KEYS.admin.list({ skip, take: size }),
    queryFn: async () => {
      const response = await getAllCourses({ skip, take: size }, authHeaders);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch courses');
      }
      return {
        courses: response.data.items,
        pagination: response.data.pagination,
      };
    },
  });

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <CoursesContent initialPage={page} initialSize={size} />
    </HydrationBoundary>
  );
}
