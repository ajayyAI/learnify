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
      <div className="mx-auto px-2 sm:px-0">
        <div className="py-10 sm:container">
          <h1 className="pb-5 font-bold text-2xl sm:text-4xl">
            Explore Our Courses
          </h1>
          <CourseList />
        </div>
      </div>
    </HydrationBoundary>
  );
};

export default CoursesPage;
