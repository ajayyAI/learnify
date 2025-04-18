import {
  onGetCourse,
  onGetCourses1,
  onGetEnrolledCourses,
  onGetLectureDetails,
} from '@/actions/course';
import type { CourseCreateFormValues } from '@/app/(admin)/dashboard/courses/_components/forms/schema';
import type { CourseEditFormValues } from '@/app/(admin)/dashboard/courses/edit/[courseId]/_components/schema';
import type { ApiClientResponse } from '@/lib/api/types';
import {
  addInstructorToCourse,
  createCourse,
  deleteCourse,
  getCourseById,
  getCourseBySlug,
  hardDeleteCourse,
  removeInstructorFromCourse,
  updateCourse,
  updateCourseStatus,
} from '@/services';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { Course, PublishStatus } from '@learnify/types';
import type { Instructor } from '@learnify/types';
import {
  type QueryKey,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

type InstructorLike = string | Pick<Instructor, 'id'>;

const courseListQueryKey: QueryKey = ['admin', 'courses'];
const getCourseQueryKey = (id: string): QueryKey => ['admin', 'course', id];
const getCourseBySlugQueryKey = (slug: string): QueryKey => [
  'admin',
  'course',
  'slug',
  slug,
];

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
      queryClient.invalidateQueries({ queryKey: courseListQueryKey });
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
        ? Number(newData.salePrice)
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

/**
 * Hook for adding an instructor to a course (optimistic UI)
 */
export const useAddInstructorToCourse = ({
  courseId,
  onSuccess,
}: {
  courseId: string;
  onSuccess?: () => void;
}) => {
  const queryClient = useQueryClient();
  const courseQueryKey = getCourseQueryKey(courseId);

  const { mutate, isPending } = useMutation({
    mutationFn: async (instructorId: string) =>
      addInstructorToCourse(courseId, instructorId),
    onMutate: async (instructorId) => {
      await queryClient.cancelQueries({ queryKey: courseQueryKey });

      // --- optimistic update ------------------------------------------------
      const previousCourse = queryClient.getQueryData<Course>(courseQueryKey);

      if (previousCourse) {
        queryClient.setQueryData<Course>(courseQueryKey, {
          ...previousCourse,
          instructors: [...(previousCourse.instructors ?? []), instructorId],
        } as Course);
      }
      return { previousCourse };
    },
    onSuccess: () => {
      toast.success('Instructor added successfully');
      onSuccess?.();
    },
    onError: (error, _instructorId, context) => {
      if (context?.previousCourse) {
        queryClient.setQueryData(courseQueryKey, context.previousCourse);
      }
      toast.error(
        error instanceof Error ? error.message : 'Failed to add instructor'
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: courseQueryKey });
      queryClient.invalidateQueries({ queryKey: courseListQueryKey });
    },
  });

  return { addInstructor: mutate, isAdding: isPending };
};

/**
 * Hook for removing an instructor from a course (optimistic UI)
 */
export const useRemoveInstructorFromCourse = ({
  courseId,
  onSuccess,
}: {
  courseId: string;
  onSuccess?: () => void;
}) => {
  const queryClient = useQueryClient();
  const courseQueryKey = getCourseQueryKey(courseId);

  const { mutate, isPending } = useMutation({
    mutationFn: async (instructorId: string) =>
      removeInstructorFromCourse(courseId, instructorId),
    onMutate: async (instructorId) => {
      await queryClient.cancelQueries({ queryKey: courseQueryKey });

      // --- optimistic update ------------------------------------------------
      const previousCourse = queryClient.getQueryData<Course>(courseQueryKey);

      if (previousCourse) {
        queryClient.setQueryData<Course>(courseQueryKey, {
          ...previousCourse,
          instructors: (previousCourse.instructors as InstructorLike[]).filter(
            (inst) =>
              typeof inst === 'string'
                ? inst !== instructorId
                : inst.id !== instructorId
          ),
        });
      }

      return { previousCourse };
    },
    onSuccess: () => {
      toast.success('Instructor removed successfully');
      onSuccess?.();
    },
    onError: (error, _instructorId, context) => {
      if (context?.previousCourse) {
        queryClient.setQueryData(courseQueryKey, context.previousCourse);
      }
      toast.error(
        error instanceof Error ? error.message : 'Failed to remove instructor'
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: courseQueryKey });
      queryClient.invalidateQueries({ queryKey: courseListQueryKey });
    },
  });

  return { removeInstructor: mutate, isRemoving: isPending };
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
