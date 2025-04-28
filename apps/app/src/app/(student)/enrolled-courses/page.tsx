import { ENROLLMENT_KEYS } from '@/constants/queries';
import { getMyEnrollments } from '@/services/enrollment-service';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { QueryClient } from '@tanstack/react-query';
import { EnrolledCoursesList } from './_components/enrolled-courses-list';

/**
 * Enrolled Courses Page
 * Displays a list of courses the current user is enrolled in
 * Uses server-side data prefetching for optimal performance
 */
export default async function EnrolledCoursesPage() {
  // Prefetch enrollments data on the server
  const queryClient = new QueryClient();

  // Create a query key for my enrollments with status filter
  const params = { status: 'ACTIVE' };
  const myEnrollmentsQueryKey = [...ENROLLMENT_KEYS.lists(), 'my', params];

  // Prefetch with the standard query key
  await queryClient.prefetchQuery({
    queryKey: myEnrollmentsQueryKey,
    queryFn: async () => {
      const response = await getMyEnrollments(params);

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch enrollments');
      }

      return {
        enrollments: response.data.items,
        pagination: response.data.pagination,
      };
    },
  });

  const dehydratedState = dehydrate(queryClient);

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="font-bold text-3xl tracking-tight">
          My Enrolled Courses
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Continue learning with your enrolled courses
        </p>
      </div>

      <HydrationBoundary state={dehydratedState}>
        <EnrolledCoursesList />
      </HydrationBoundary>
    </div>
  );
}
