import { onGetCourse } from '@/actions/course';
import BackdropGradient from '@/components/global/backdrop-gradient';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import { Navbar } from '../_components/navbar';
import CourseContent from './_components/course-content';
import { CourseHero } from './_components/course-hero';
import { WhatYoullLearnCard } from './_components/course-learnings';
import { CourseSidebar } from './_components/course-sidebar';
import { CourseStats } from './_components/course-stats';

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
        <div className="relative min-h-[400px]">
          <div className="container mx-auto px-4">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-8 py-12 lg:flex-row">
              {/* Main Content Column */}
              <div className="flex flex-1 flex-col gap-8">
                <CourseHero slug={slug} />
                <CourseStats slug={slug} />
                <WhatYoullLearnCard slug={slug} />
                <CourseContent slug={slug} />
              </div>
              {/* Sidebar (visible on large screens) */}
              <div className="hidden lg:block lg:w-[330px]">
                <CourseSidebar slug={slug} />
              </div>
            </div>
          </div>
        </div>
      </BackdropGradient>
    </HydrationBoundary>
  );
};

export default CoursePage;
