import { onGetCourses } from '@/actions/course';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import CourseList from './_components/course-list';

const CoursesPage = async () => {
  const client = new QueryClient();

  await client.prefetchQuery({
    queryKey: ['courses'],
    queryFn: onGetCourses,
  });

  return (
    <HydrationBoundary state={dehydrate(client)}>
      <div className="container grid gap-5 py-5 sm:grid-cols-2 2xl:grid-cols-4">
        <CourseList />
      </div>
    </HydrationBoundary>
  );
};

export default CoursesPage;
