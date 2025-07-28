import type { CourseCreateFormValues } from '@/app/(admin)/dashboard/courses/_components/forms/schema';
import { toast } from '@/components/ui/sonner';
import { COURSE_KEYS, ENROLLMENT_STATUS_KEYS } from '@/constants/queries';
import type { ApiClientResponse } from '@/lib/api/types';
import type { PaginationMeta } from '@/lib/api/types';
import {
  createCourse,
  deleteCourse,
  getAllCourses,
  getCourseBySlug,
  getCourseEnrollmentStatus,
  hardDeleteCourse,
} from '@/services';
import type { CourseQueryParams } from '@/types';
import {
  type Course,
  CourseAccessStatus,
  type PublishStatus,
  type TransformedCourse,
} from '@/types';
import {
  type QueryKey,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

const courseListQueryKey: QueryKey = COURSE_KEYS.admin.lists();
const getCourseQueryKey = (id: string): QueryKey =>
  COURSE_KEYS.admin.detail(id);
const getCourseBySlugQueryKey = (slug: string): QueryKey =>
  COURSE_KEYS.bySlugDetail(slug);

/**
 * Hook for fetching a course by slug
 * @param slug - Course slug
 * @param options - Additional options like includeRelations
 * @returns Query result containing course data with optional relations and metadata
 */
export const useCourseBySlug = ({
  slug,
  options: { includeRelations = false },
}: {
  slug: string;
  options: { includeRelations?: boolean };
}) => {
  return useQuery({
    queryKey: getCourseBySlugQueryKey(slug),
    queryFn: async () => {
      const response: ApiClientResponse<Course | TransformedCourse> =
        await getCourseBySlug(slug, { includeRelations });
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch course');
      }
      return response.data;
    },
    enabled: !!slug,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};

/**
 * Hook for fetching a list of courses
 * @param params - Optional query parameters
 * @returns Query result containing courses data and pagination metadata
 */
export const useCourses = (params?: CourseQueryParams) => {
  return useQuery<{ courses: Course[]; pagination: PaginationMeta }, Error>({
    queryKey: params ? [...COURSE_KEYS.lists(), params] : COURSE_KEYS.lists(),
    queryFn: async () => {
      const response = await getAllCourses(params);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch courses');
      }
      return {
        courses: response.data.items,
        pagination: response.data.pagination,
      };
    },
    staleTime: 5 * 60 * 1000,
  });
};

export const useCoursesAdmin = (params?: CourseQueryParams) => {
  return useQuery<{ courses: Course[]; pagination: PaginationMeta }, Error>({
    queryKey: params ? [...COURSE_KEYS.lists(), params] : COURSE_KEYS.lists(),
    queryFn: async () => {
      const response = await getAllCourses(params);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch courses');
      }
      return {
        courses: response.data.items,
        pagination: response.data.pagination,
      };
    },
    staleTime: 5 * 60 * 1000,
  });
};

/**
 * Hook for creating a new course with optimistic UI
 * @param options - Optional success callback
 * @returns An object with handleSubmit function and isPending state
 */
export const useCreateCourse = ({
  onSuccess,
}: {
  onSuccess?: (course: Course) => void;
} = {}) => {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: CourseCreateFormValues) => {
      const response: ApiClientResponse<Course> = await createCourse(data);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to create course');
      }
      return response.data;
    },
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey: courseListQueryKey });

      const previousCourses =
        queryClient.getQueryData<Course[]>(courseListQueryKey);

      const optimisticCourse: Partial<Course> = {
        id: `temp-${Date.now()}`,
        title: newData.title,
        subtitle: newData.subtitle || '',
        categoryId: newData.categoryId,
        level: newData.level,
        status: 'DRAFT' as PublishStatus,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      queryClient.setQueryData<Course[]>(courseListQueryKey, (old = []) => {
        return [...old, optimisticCourse as Course];
      });

      return { previousCourses };
    },
    onSuccess: (data) => {
      toast.success('Course created successfully');
      onSuccess?.(data);
    },
    onError: (error, _newData, context) => {
      if (context?.previousCourses) {
        queryClient.setQueryData(courseListQueryKey, context.previousCourses);
      }
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to create course';
      toast.error(errorMessage);
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: courseListQueryKey,
      });
    },
  });

  const handleSubmit = (data: CourseCreateFormValues) => {
    mutate(data);
  };

  return { handleSubmit, isPending };
};

/**
 * Hook for deleting a course with optimistic UI
 * @param options - Optional success callback and hard delete flag
 * @returns An object with deleteCategory function and isDeleting state
 */
export const useDeleteCourse = ({
  onSuccess,
  hardDelete = false,
}: {
  onSuccess?: () => void;
  hardDelete?: boolean;
} = {}) => {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: async (courseId: string) => {
      let response: ApiClientResponse<void>;

      if (hardDelete) {
        response = await hardDeleteCourse(courseId);
      } else {
        response = await deleteCourse(courseId);
      }

      if (!response.success) {
        throw new Error(
          response.error ||
            `Failed to ${hardDelete ? 'permanently ' : ''}delete course`
        );
      }

      return courseId;
    },
    onMutate: async (courseId) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: courseListQueryKey });
      await queryClient.cancelQueries({
        queryKey: getCourseQueryKey(courseId),
      });

      // Snapshot the previous values
      const previousCourses =
        queryClient.getQueryData<Course[]>(courseListQueryKey);
      const previousCourse = queryClient.getQueryData<Course>(
        getCourseQueryKey(courseId)
      );

      // Find the course slug if available to also update slug-based queries
      const course =
        previousCourse || previousCourses?.find((c) => c.id === courseId);
      let courseSlugQueryKey: QueryKey | undefined;

      if (course?.slug) {
        courseSlugQueryKey = getCourseBySlugQueryKey(course.slug);
        await queryClient.cancelQueries({ queryKey: courseSlugQueryKey });
      }

      if (previousCourses) {
        queryClient.setQueryData<Course[]>(
          courseListQueryKey,
          previousCourses.filter((c) => c.id !== courseId)
        );
      }

      queryClient.removeQueries({ queryKey: getCourseQueryKey(courseId) });
      if (courseSlugQueryKey) {
        queryClient.removeQueries({ queryKey: courseSlugQueryKey });
      }

      return {
        previousCourses,
        previousCourse,
        courseSlugQueryKey,
        courseSlug: course?.slug,
      };
    },
    onSuccess: (_courseId) => {
      toast.success(
        `Course ${hardDelete ? 'permanently ' : ''}deleted successfully`
      );
      onSuccess?.();
    },
    onError: (error, courseId, context) => {
      if (context?.previousCourses) {
        queryClient.setQueryData(courseListQueryKey, context.previousCourses);
      }

      if (context?.previousCourse) {
        queryClient.setQueryData(
          getCourseQueryKey(courseId),
          context.previousCourse
        );
      }

      if (context?.courseSlugQueryKey && context.previousCourse) {
        queryClient.setQueryData(
          context.courseSlugQueryKey,
          context.previousCourse
        );
      }

      const errorMessage =
        error instanceof Error
          ? error.message
          : `Failed to ${hardDelete ? 'permanently ' : ''}delete course`;
      toast.error(errorMessage);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: courseListQueryKey });
    },
  });

  return { deleteCourse: mutate, isDeleting: isPending };
};

interface UseCourseEnrollmentStatusOptions {
  enabled?: boolean;
  staleTime?: number;
  refetchOnWindowFocus?: boolean;
  refetchOnMount?: boolean;
  refetchOnReconnect?: boolean;
  isAuthenticated?: boolean;
}

/**
 * Optimized hook to fetch enrollment status with better caching strategy
 * Uses longer cache times and smarter defaults to reduce loading states
 *
 * @param courseId - The ID of the course to check enrollment status for
 * @param options - Configuration options for the query
 * @returns Query result with enrollment status data
 */
export function useCourseEnrollmentStatus(
  courseId: string,
  options: UseCourseEnrollmentStatusOptions = {}
) {
  const {
    enabled = true,
    staleTime = 5 * 60 * 1000, // 5 minutes by default (longer cache)
    refetchOnWindowFocus = false, // Reduce unnecessary refetches
    refetchOnMount = false, // Don't refetch on every mount
    refetchOnReconnect = true,
    isAuthenticated = false,
  } = options;

  return useQuery({
    queryKey: ENROLLMENT_STATUS_KEYS.detail(courseId),
    queryFn: async () => {
      try {
        // Skip API call if courseId is empty or user is not authenticated
        if (!courseId || !isAuthenticated) {
          return { accessStatus: CourseAccessStatus.NOT_ENROLLED };
        }

        const response = await getCourseEnrollmentStatus(courseId);

        if (!response.success || !response.data) {
          return { accessStatus: CourseAccessStatus.NOT_ENROLLED };
        }

        return response.data;
      } catch (_error) {
        // If there's an error (like unauthorized), default to NOT_ENROLLED
        return { accessStatus: CourseAccessStatus.NOT_ENROLLED };
      }
    },
    // Only enable the query if courseId exists, user is authenticated, and the enabled option is true
    enabled: enabled && Boolean(courseId) && isAuthenticated,
    staleTime,
    refetchOnWindowFocus,
    refetchOnMount,
    refetchOnReconnect,
    // Reduce retries for faster failure handling
    retry: 1,
    retryDelay: 1000,
    // Longer cache time for enrollment status (changes infrequently)
    gcTime: 10 * 60 * 1000, // 10 minutes
    // Add placeholder data to prevent loading states
    placeholderData: { accessStatus: CourseAccessStatus.NOT_ENROLLED },
  });
}
