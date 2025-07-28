import { getAdminCourseById } from '@/services/course-admin-service';
import { type QueryKey, useQuery } from '@tanstack/react-query';

const queryKey: QueryKey = ['admin', 'courses'];

export const useAdminCourse = (courseId: string) => {
  return useQuery({
    queryKey: [...queryKey, courseId],
    queryFn: async () => {
      const response = await getAdminCourseById(courseId);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch course');
      }
      return response.data;
    },
    enabled: !!courseId,
    throwOnError: false,
    staleTime: 1000 * 60 * 2, // 2 minutes for editing
    gcTime: 1000 * 60 * 10, // 10 minutes
  });
};
