import {
  onGetCourse,
  onGetCourses,
  onGetLectureDetails,
} from '@/actions/course';
import { useQuery } from '@tanstack/react-query';

export const useCourses = () => {
  const { data } = useQuery({
    queryKey: ['courses'],
    queryFn: () => onGetCourses(),
  });

  return { data };
};

export const useCourse = (slug: string) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['course', slug],
    queryFn: () => onGetCourse(slug),
  });

  return { data, isLoading, error };
};

export const useLecture = (lectureId: string) => {
  return useQuery({
    queryKey: ['lecture', lectureId],
    queryFn: () => onGetLectureDetails(lectureId),
  });
};
