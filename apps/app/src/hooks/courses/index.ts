import { onGetCourse, onGetCourses } from '@/actions/course';
import { useQuery } from '@tanstack/react-query';

export const useCourses = () => {
  const { data } = useQuery({
    queryKey: ['courses'],
    queryFn: () => onGetCourses(),
  });

  return { data };
};

export const useCourse = (slug: string) => {
  const { data, isLoading } = useQuery({
    queryKey: ['course', slug],
    queryFn: () => onGetCourse(slug),
  });

  return { data, isLoading };
};
