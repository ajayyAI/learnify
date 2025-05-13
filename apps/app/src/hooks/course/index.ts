import type { CourseCreateFormValues } from '@/app/(admin)/dashboard/courses/_components/forms/schema';
import type { CourseEditFormValues } from '@/app/(admin)/dashboard/courses/edit/[courseId]/_components/schema';
import { COURSE_KEYS, ENROLLMENT_STATUS_KEYS } from '@/constants/queries';
import type { ApiClientResponse } from '@/lib/api/types';
import type { PaginationMeta } from '@/lib/api/types';
import {
  createCourse,
  deleteCourse,
  getAllCourses,
  getCourseById,
  getCourseBySlug,
  getCourseEnrollmentStatus,
  getCoursesAdmin,
  hardDeleteCourse,
  updateCourse,
  updateCourseStatus,
} from '@/services';
import type { CourseQueryParams } from '@/types';
import { toast } from '@learnify/design-system/components/ui/sonner';
import {
  type Course,
  CourseAccessStatus,
  type PublishStatus,
  type TransformedCourse,
} from '@learnify/types';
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
 * Hook for fetching a course by ID
 * @param id - Course ID
 * @returns Query result containing course data
 */
export const useCourseById = ({
  courseId,
  options: { includeRelations = false },
}: { courseId: string; options: { includeRelations?: boolean } }) => {
  return useQuery({
    queryKey: getCourseQueryKey(courseId),
    queryFn: async () => {
      const response: ApiClientResponse<Course> = await getCourseById(
        courseId,
        { includeRelations }
      );
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch course');
      }
      return response.data;
    },
    enabled: !!courseId,
  });
};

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
      const response = await getCoursesAdmin(params);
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
 * Hook for updating an existing course with optimistic UI
 * @param options - Course ID and optional callbacks
 * @returns An object with handleSubmit function and isPending state
 */
export const useUpdateCourse = ({
  courseId,
  onSuccess,
}: {
  courseId: string;
  onSuccess?: (course: Course) => void;
}) => {
  const queryClient = useQueryClient();
  const courseQueryKey = getCourseQueryKey(courseId);

  const getOptimisticCourse = (
    previousCourse: Course,
    newData: CourseEditFormValues
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
  ): Course => ({
    ...previousCourse,
    title: newData.title !== undefined ? newData.title : previousCourse.title,
    subtitle:
      newData.subtitle !== undefined
        ? newData.subtitle || ''
        : previousCourse.subtitle || '',
    description:
      newData.description !== undefined
        ? newData.description
        : previousCourse.description || '',
    categoryId:
      newData.categoryId !== undefined
        ? newData.categoryId
        : previousCourse.categoryId,
    level: newData.level !== undefined ? newData.level : previousCourse.level,
    price:
      newData.price !== undefined
        ? Number(newData.price)
        : previousCourse.price,
    salePrice:
      newData.salePrice !== undefined
        ? newData.salePrice || null
        : previousCourse.salePrice,
    salePriceEndDate:
      newData.salePriceEndDate !== undefined
        ? newData.salePriceEndDate?.toISOString() || null
        : previousCourse.salePriceEndDate,
    learningObjectives:
      newData.learningObjectives !== undefined
        ? newData.learningObjectives
        : previousCourse.learningObjectives,
    prerequisites:
      newData.prerequisites !== undefined
        ? newData.prerequisites
        : previousCourse.prerequisites,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: CourseEditFormValues) => {
      const response: ApiClientResponse<Course> = await updateCourse(
        courseId,
        data
      );
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to update course');
      }
      return response.data;
    },
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey: courseQueryKey });
      await queryClient.cancelQueries({ queryKey: courseListQueryKey });

      const previousCourse = queryClient.getQueryData<Course>(courseQueryKey);
      const previousCourses =
        queryClient.getQueryData<Course[]>(courseListQueryKey);

      if (previousCourse) {
        const updatedCourse = getOptimisticCourse(previousCourse, newData);
        queryClient.setQueryData<Course>(courseQueryKey, updatedCourse);

        if (previousCourses) {
          queryClient.setQueryData<Course[]>(
            courseListQueryKey,
            previousCourses.map((course) =>
              course.id === courseId ? updatedCourse : course
            )
          );
        }
      }

      return { previousCourse, previousCourses };
    },
    onSuccess: (data) => {
      toast.success('Course updated successfully');
      onSuccess?.(data);
    },
    onError: (error, _newData, context) => {
      if (context?.previousCourse) {
        queryClient.setQueryData(courseQueryKey, context.previousCourse);
      }
      if (context?.previousCourses) {
        queryClient.setQueryData(courseListQueryKey, context.previousCourses);
      }
      const errorMessage =
        error instanceof Error ? error.message : 'Failed to update course';
      toast.error(errorMessage);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: courseQueryKey });
      queryClient.invalidateQueries({ queryKey: courseListQueryKey });
    },
  });

  const handleSubmit = (data: CourseEditFormValues) => {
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

/**
 * Hook for updating a course's status with optimistic UI
 * @param options - Optional success callback and validation error handler
 * @returns Object with updateStatus function and isUpdating state
 */
export const useUpdateCourseStatus = ({
  onSuccess,
  onValidationError,
}: {
  onSuccess?: (course: Course) => void;
  onValidationError?: (errors: string[]) => void;
} = {}) => {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: async ({
      courseId,
      status,
    }: { courseId: string; status: PublishStatus }) => {
      const response: ApiClientResponse<Course> = await updateCourseStatus(
        courseId,
        status
      );

      if (!response.success || !response.data) {
        // Extract validation errors from structured error details
        if (response.errorDetails?.details) {
          throw new Error(response.errorDetails.message, {
            cause: { validationErrors: response.errorDetails.details },
          });
        }

        // Handle string error response
        throw new Error(response.error || 'Failed to update course status');
      }

      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Course status updated successfully');
      onSuccess?.(data);
    },
    onError: (error) => {
      // Check if this is a validation error with details
      if (
        error instanceof Error &&
        error.cause &&
        typeof error.cause === 'object' &&
        'validationErrors' in error.cause
      ) {
        const validationErrors = (error.cause as { validationErrors: string[] })
          .validationErrors;
        if (onValidationError && Array.isArray(validationErrors)) {
          onValidationError(validationErrors);
          return;
        }
      }

      const message =
        error instanceof Error
          ? error.message
          : 'Failed to update course status';
      toast.error(message);
    },
    onSettled: (data, _error, variables) => {
      queryClient.invalidateQueries({
        queryKey: getCourseQueryKey(variables.courseId),
      });
      queryClient.invalidateQueries({ queryKey: courseListQueryKey });
      if (data?.slug) {
        queryClient.invalidateQueries({
          queryKey: getCourseBySlugQueryKey(data.slug),
        });
      }
    },
  });
  return { updateStatus: mutate, isUpdating: isPending };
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
 * Hook to fetch the enrollment status for a course
 * This is separate from the course data to allow for global caching of course data
 * while still providing user-specific enrollment status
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
    staleTime = 1000 * 60, // 1 minute by default
    refetchOnWindowFocus = true,
    refetchOnMount = true,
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
    // Retry failed queries a limited number of times
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    // Ensure we have a consistent cache time
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}
