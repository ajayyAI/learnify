import { onGetEnrolledCourses } from '@/actions/course';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import EnrolledCoursesList from './_components/enrolled-courses-list';

const EnrolledCoursesPage = async () => {
  const queryClient = new QueryClient();

  await queryClient.prefetchQuery({
    queryKey: ['enrolled-courses'],
    queryFn: () => onGetEnrolledCourses(),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="py-10 sm:container">
        <h1 className="pb-5 font-bold text-2xl sm:text-4xl">
          Your Enrolled Courses
        </h1>
        <EnrolledCoursesList />
      </div>
    </HydrationBoundary>
  );
};

export default EnrolledCoursesPage;
