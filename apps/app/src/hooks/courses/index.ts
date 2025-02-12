import { onGetCourses } from '@/actions/course';
import { useQuery } from '@tanstack/react-query';

export const useCourses = () => {
  const { data } = useQuery({
    queryKey: ['courses'],
    queryFn: () => onGetCourses(),
  });

  return { data };
};
