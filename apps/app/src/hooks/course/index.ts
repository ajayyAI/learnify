import {
  onGetCourse,
  onGetCourses1,
  onGetEnrolledCourses,
  onGetLectureDetails,
} from '@/actions/course';
import {
  type CourseFormValues,
  CourseSchema,
} from '@/components/forms/course/schema';
import type { ApiClientResponse } from '@/lib/api/types';
import {
  createCourse,
  deleteCourse,
  getCourseById,
  getCourseBySlug,
  hardDeleteCourse,
  updateCourse,
  updateCourseStatus,
} from '@/services';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { Course, PublishStatus } from '@learnify/types';
import {
  type QueryKey,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

const courseListQueryKey: QueryKey = ['admin', 'courses'];
const getCourseQueryKey = (id: string): QueryKey => ['admin', 'course', id];
const getCourseBySlugQueryKey = (slug: string): QueryKey => [
  'admin',
  'course',
  'slug',
  slug,
];

/**
 * Hook for managing course form state and validation
 * @param initialData - Optional initial course data for edit mode
 * @returns Form handling utilities with validation
 */
export const useCourseForm = (initialData?: Course) => {
  const defaultValues: Partial<CourseFormValues> = {
    title: initialData?.title || '',
    subtitle: initialData?.subtitle || '',
    description: initialData?.description || '',
    categoryId: initialData?.categoryId || initialData?.category?.id || '',
    level: initialData?.level || undefined,
    price: initialData?.price ? String(initialData.price) : undefined,
    salePrice: initialData?.salePrice
      ? String(initialData.salePrice)
      : undefined,
    salePriceEndDate: initialData?.salePriceEndDate
      ? new Date(initialData.salePriceEndDate)
      : null,
    learningObjectives: initialData?.learningObjectives || [],
    prerequisites: initialData?.prerequisites || [],
  };

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    control,
  } = useForm<CourseFormValues>({
    resolver: zodResolver(CourseSchema),
    defaultValues,
  });

  return {
    register,
    handleSubmit,
    errors,
    reset,
    control,
  };
};

/**
 * Hook for fetching a course by ID
 * @param id - Course ID
 * @returns Query result containing course data
 */
export const useCourseById = (id: string) => {
  return useQuery({
    queryKey: getCourseQueryKey(id),
    queryFn: async () => {
      const response: ApiClientResponse<Course> = await getCourseById(id);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch course');
      }
      return response.data;
    },
    enabled: !!id,
  });
};

/**
 * Hook for fetching a course by slug
 * @param slug - Course slug
 * @returns Query result containing course data
 */
export const useCourseBySlug = (slug: string) => {
  return useQuery({
    queryKey: getCourseBySlugQueryKey(slug),
    queryFn: async () => {
      const response: ApiClientResponse<Course> = await getCourseBySlug(slug);
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to fetch course');
      }
      return response.data;
    },
    enabled: !!slug,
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
    mutationFn: async (data: CourseFormValues) => {
      // Only send the minimal required properties according to API DTO
      const createData = {
        title: data.title,
        categoryId: data.categoryId,
        subtitle: data.subtitle || '',
        level: data.level,
      };
      const response: ApiClientResponse<Course> =
        await createCourse(createData);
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
      queryClient.invalidateQueries({ queryKey: courseListQueryKey });
    },
  });

  const handleSubmit = (data: CourseFormValues) => {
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
    newData: Partial<CourseFormValues>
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
        ? newData.description || ''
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
        ? Number(newData.salePrice)
        : previousCourse.salePrice,
    learningObjectives:
      newData.learningObjectives !== undefined
        ? newData.learningObjectives
        : previousCourse.learningObjectives,
    prerequisites:
      newData.prerequisites !== undefined
        ? newData.prerequisites
        : previousCourse.prerequisites,
    updatedAt: new Date().toISOString(),
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: Partial<CourseFormValues>) => {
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
      const cachedCourse = queryClient.getQueryData<Course>(courseQueryKey);
      const courseSlugQueryKey = cachedCourse?.slug
        ? getCourseBySlugQueryKey(cachedCourse.slug)
        : null;

      await queryClient.cancelQueries({ queryKey: courseQueryKey });
      await queryClient.cancelQueries({ queryKey: courseListQueryKey });
      if (courseSlugQueryKey) {
        await queryClient.cancelQueries({ queryKey: courseSlugQueryKey });
      }

      const previousCourse = cachedCourse;
      const previousCourses =
        queryClient.getQueryData<Course[]>(courseListQueryKey);
      const previousCourseBySlug = courseSlugQueryKey
        ? queryClient.getQueryData<Course>(courseSlugQueryKey)
        : null;

      if (!previousCourse) {
        return {
          previousCourse,
          previousCourses,
          previousCourseBySlug,
          courseSlugQueryKey,
        };
      }

      const optimisticCourse = getOptimisticCourse(previousCourse, newData);

      queryClient.setQueryData(courseQueryKey, optimisticCourse);

      if (previousCourses) {
        queryClient.setQueryData<Course[]>(
          courseListQueryKey,
          previousCourses.map((c) => (c.id === courseId ? optimisticCourse : c))
        );
      }

      if (courseSlugQueryKey) {
        queryClient.setQueryData(courseSlugQueryKey, optimisticCourse);
      }

      return {
        previousCourse,
        previousCourses,
        previousCourseBySlug,
        courseSlugQueryKey,
      };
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

      if (context?.courseSlugQueryKey && context.previousCourseBySlug) {
        queryClient.setQueryData(
          context.courseSlugQueryKey,
          context.previousCourseBySlug
        );
      }

      const errorMessage =
        error instanceof Error ? error.message : 'Failed to update course';
      toast.error(errorMessage);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: courseQueryKey });
      queryClient.invalidateQueries({ queryKey: courseListQueryKey });

      const currentCourse = queryClient.getQueryData<Course>(courseQueryKey);
      if (currentCourse?.slug) {
        queryClient.invalidateQueries({
          queryKey: getCourseBySlugQueryKey(currentCourse.slug),
        });
      }
    },
  });

  const handleSubmit = (data: CourseFormValues) => {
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
      await queryClient.cancelQueries({ queryKey: courseListQueryKey });
      await queryClient.cancelQueries({
        queryKey: getCourseQueryKey(courseId),
      });

      const previousCourses =
        queryClient.getQueryData<Course[]>(courseListQueryKey);
      const previousCourse = queryClient.getQueryData<Course>(
        getCourseQueryKey(courseId)
      );

      const course =
        previousCourse || previousCourses?.find((c) => c.id === courseId);
      const courseSlugQueryKey = course?.slug
        ? getCourseBySlugQueryKey(course.slug)
        : null;

      if (courseSlugQueryKey) {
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
 * @param options - Optional success callback
 * @returns Object with updateStatus function and isUpdating state
 */
export const useUpdateCourseStatus = ({
  onSuccess,
}: {
  onSuccess?: (course: Course) => void;
} = {}) => {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: async ({
      courseId,
      status,
    }: { courseId: string; status: string }) => {
      const response: ApiClientResponse<Course> = await updateCourseStatus(
        courseId,
        status
      );
      if (!response.success || !response.data) {
        throw new Error(response.error || 'Failed to update course status');
      }
      return response.data;
    },
    onMutate: async ({ courseId, status }) => {
      const courseQueryKey = getCourseQueryKey(courseId);

      const cachedCourse = queryClient.getQueryData<Course>(courseQueryKey);
      const cachedCourses =
        queryClient.getQueryData<Course[]>(courseListQueryKey);

      const courseSlugQueryKey = cachedCourse?.slug
        ? getCourseBySlugQueryKey(cachedCourse.slug)
        : null;

      await queryClient.cancelQueries({ queryKey: courseQueryKey });
      await queryClient.cancelQueries({ queryKey: courseListQueryKey });
      if (courseSlugQueryKey) {
        await queryClient.cancelQueries({ queryKey: courseSlugQueryKey });
      }

      const previousCourse = cachedCourse;
      const previousCourses = cachedCourses;
      const previousCourseBySlug = courseSlugQueryKey
        ? queryClient.getQueryData<Course>(courseSlugQueryKey)
        : null;

      if (!cachedCourse) {
        return {
          previousCourse,
          previousCourses,
          previousCourseBySlug,
          courseSlugQueryKey,
        };
      }

      const optimisticCourse: Course = {
        ...cachedCourse,
        status: status as PublishStatus,
        updatedAt: new Date().toISOString(),
      };

      queryClient.setQueryData(courseQueryKey, optimisticCourse);

      if (previousCourses) {
        queryClient.setQueryData<Course[]>(
          courseListQueryKey,
          previousCourses.map((c) => (c.id === courseId ? optimisticCourse : c))
        );
      }

      if (courseSlugQueryKey) {
        queryClient.setQueryData(courseSlugQueryKey, optimisticCourse);
      }

      return {
        previousCourse,
        previousCourses,
        previousCourseBySlug,
        courseSlugQueryKey,
      };
    },
    onSuccess: (data) => {
      toast.success('Course status updated successfully');
      onSuccess?.(data);
    },
    onError: (error, variables, context) => {
      if (context?.previousCourse) {
        queryClient.setQueryData(
          getCourseQueryKey(variables.courseId),
          context.previousCourse
        );
      }

      if (context?.previousCourses) {
        queryClient.setQueryData(courseListQueryKey, context.previousCourses);
      }

      if (context?.courseSlugQueryKey && context.previousCourseBySlug) {
        queryClient.setQueryData(
          context.courseSlugQueryKey,
          context.previousCourseBySlug
        );
      }

      const errorMessage =
        error instanceof Error
          ? error.message
          : 'Failed to update course status';
      toast.error(errorMessage);
    },
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({
        queryKey: getCourseQueryKey(variables.courseId),
      });
      queryClient.invalidateQueries({ queryKey: courseListQueryKey });

      const currentCourse = queryClient.getQueryData<Course>(
        getCourseQueryKey(variables.courseId)
      );
      if (currentCourse?.slug) {
        queryClient.invalidateQueries({
          queryKey: getCourseBySlugQueryKey(currentCourse.slug),
        });
      }
    },
  });

  return { updateStatus: mutate, isUpdating: isPending };
};

// TODO: used in the client side
export const useCourses = () => {
  return useQuery({
    queryKey: courseListQueryKey,
    queryFn: () => onGetCourses1(),
  });
};

export const useCourse = (slug: string) => {
  return useQuery({
    queryKey: getCourseBySlugQueryKey(slug),
    queryFn: () => onGetCourse(slug),
  });
};

export const useLecture = (lectureId: string) => {
  return useQuery({
    queryKey: ['admin', 'lecture', lectureId],
    queryFn: () => onGetLectureDetails(lectureId),
  });
};

export const useEnrolledCourses = () => {
  return useQuery({
    queryKey: ['admin', 'enrolled-courses'],
    queryFn: onGetEnrolledCourses,
  });
};
