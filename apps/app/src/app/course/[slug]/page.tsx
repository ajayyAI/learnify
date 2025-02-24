import { onGetCourse } from '@/actions/course';
import BackdropGradient from '@/components/global/backdrop-gradient';
import Navbar from '@/components/global/navbar';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import { CourseContent } from './_components/course-contents';
import { CourseDescription } from './_components/course-description';
import { CourseHero } from './_components/course-hero';
import { CourseInstructors } from './_components/instructors';
import { WhatYoullLearnCard } from './_components/learnings';
import { CourseRequirements } from './_components/requirements';
import { CourseSidebar } from './_components/sidebar';
import { CourseStats } from './_components/stats';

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
      <Navbar showMenu={false} />
      <BackdropGradient className="h-[420px] w-[420px] opacity-30">
        <div className="relative min-h-[400px]">
          <div className="container mx-auto px-4">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-8 py-12 lg:flex-row">
              {/* Main Content Column */}
              <div className="flex flex-1 flex-col gap-8">
                <CourseHero slug={slug} />
                <CourseStats slug={slug} />
                <WhatYoullLearnCard slug={slug} />
                <CourseContent slug={slug} />
                <CourseRequirements slug={slug} />
                <CourseDescription slug={slug} />
                <CourseInstructors slug={slug} />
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
