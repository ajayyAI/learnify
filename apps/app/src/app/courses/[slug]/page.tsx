import { onGetCourse } from '@/actions/course';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import { Navbar } from '../_components/navbar';

interface CoursePageProps {
  params: {
    slug: string;
  };
}

const CoursePage = async ({ params }: CoursePageProps) => {
  const client = new QueryClient();

  await client.prefetchQuery({
    queryKey: ['course', params.slug],
    queryFn: () => onGetCourse(params.slug),
  });

  return (
    <HydrationBoundary state={dehydrate(client)}>
      <Navbar />
      <div className="flex min-h-screen flex-col">
       
      </div>
    </HydrationBoundary>
  );
};

export default CoursePage;
