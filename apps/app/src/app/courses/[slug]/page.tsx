import { onGetCourse } from '@/actions/course';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import { Navbar } from '../_components/navbar';
import { CourseHero } from './_components/course-hero';

interface CoursePageProps {
  params: Promise<{
    slug: string;
  }>;
}

const CoursePage = async ({ params }: CoursePageProps) => {
  const client = new QueryClient();
  const { slug } = await params;

  await client.prefetchQuery({
    queryKey: ['course', slug],
    queryFn: () => onGetCourse(slug),
  });

  return (
    <HydrationBoundary state={dehydrate(client)}>
      <Navbar />
      <main className="container min-h-screen p-4">
        <CourseHero slug={slug} />
      </main>
    </HydrationBoundary>
  );
};

export default CoursePage;
