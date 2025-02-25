import {
  onGetCourse,
  onGetCourses,
  onGetEnrolledCourses,
  onGetLectureDetails,
} from '@/actions/course';
import { useQuery } from '@tanstack/react-query';

export const useCourses = () => {
  return useQuery({
    queryKey: ['courses'],
    queryFn: () => onGetCourses(),
  });
};

export const useCourse = (slug: string) => {
  return useQuery({
    queryKey: ['course', slug],
    queryFn: () => onGetCourse(slug),
  });
};

export const useLecture = (lectureId: string) => {
  return useQuery({
    queryKey: ['lecture', lectureId],
    queryFn: () => onGetLectureDetails(lectureId),
  });
};

export const useEnrolledCourses = () => {
  return useQuery({
    queryKey: ['enrolled-courses'],
    queryFn: onGetEnrolledCourses,
  });
};
