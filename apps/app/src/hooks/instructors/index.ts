import { addInstructorToCourse, removeInstructorFromCourse } from '@/services';
import { toast } from '@learnify/design-system/components/ui/sonner';
import {
  type Course,
  type Instructor,
  InstructorStatus,
} from '@learnify/types';
import {
  type QueryKey,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

const courseListQueryKey: QueryKey = ['admin', 'courses'];
const getCourseQueryKey = (id: string): QueryKey => ['admin', 'course', id];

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

  const { mutate, isPending } = useMutation<
    void,
    Error,
    Instructor,
    { previousCourse?: Course }
  >({
    mutationFn: async (user) => {
      const res = await addInstructorToCourse(courseId, user.id);
      if (!res.success)
        throw new Error(res.error || 'Failed to add instructor');
    },
    onMutate: async (user) => {
      await queryClient.cancelQueries({ queryKey: courseQueryKey });

      const previousCourse = queryClient.getQueryData<Course>(courseQueryKey);
      if (previousCourse) {
        const newInstructor = {
          courseId,
          instructorId: user.id,
          status: InstructorStatus.ACCEPTED,
          acceptedAt: new Date().toISOString(),
          isFeatured: false,
          displayOrder: (previousCourse.instructors ?? []).length,
          instructor: user,
        };
        queryClient.setQueryData<Course>(courseQueryKey, {
          ...previousCourse,
          instructors: [...(previousCourse.instructors ?? []), newInstructor],
        });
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
          instructors: previousCourse.instructors.filter(
            (inst) => inst.instructorId !== instructorId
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
