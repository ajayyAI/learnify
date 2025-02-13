import { onGetCourse } from '@/actions/course';
import BackdropGradient from '@/components/global/backdrop-gradient';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import { Navbar } from '../_components/navbar';
import { CourseHero } from './_components/course-hero';
import { CourseSidebar } from './_components/course-sidebar';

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
      <BackdropGradient className="h-2/6 w-4/12 opacity-30">
        <div className="relative min-h-[400px] ">
          <div className="container relative mx-auto">
            <div className="mx-auto flex max-w-[1200px] items-start gap-8 px-4 py-12">
              <div className="flex-1">
                <CourseHero slug={slug} />
              </div>
              <div className="hidden lg:block lg:w-[330px]">
                <CourseSidebar slug={slug} />
              </div>
            </div>
          </div>
        </div>
      </BackdropGradient>

      <main className="container mx-auto">
        <div className="mx-auto max-w-[1200px] px-4">
          <div className="max-w-[700px] py-8">
            {/* Course content will go here */}
          </div>
        </div>
      </main>
    </HydrationBoundary>
  );
};

export default CoursePage;
