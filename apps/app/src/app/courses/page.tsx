import { onGetCourses } from '@/actions/course';
import Navbar from '@/components/global/navbar';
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
      <div className="container">
        <Navbar />
      </div>
      <h1 className="container py-5 font-bold text-2xl md:py-10 md:text-4xl">
        Explore Our Courses
      </h1>
      <div className="container grid gap-5 py-5 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-4">
        <CourseList />
      </div>
    </HydrationBoundary>
  );
};

export default CoursesPage;
