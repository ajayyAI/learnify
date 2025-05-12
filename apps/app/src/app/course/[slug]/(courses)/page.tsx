import BackdropGradient from '@/components/global/backdrop-gradient';
import { Footer } from '@/components/global/footer';
import Navbar from '@/components/global/navbar';
import { COURSE_KEYS } from '@/constants/queries';
import { getCourseBySlug } from '@/services/course-service';
import { getQueryClient } from '@/utils/get-query-client';
import { createMetadata } from '@learnify/seo/metadata';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { CourseContent } from './_components/course-chapters';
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
  const queryClient = getQueryClient();
  const { slug } = await params;

  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';

  const courseQueryKey = COURSE_KEYS.bySlugDetail(slug);
  await queryClient.prefetchQuery({
    queryKey: courseQueryKey,
    queryFn: async () => {
      const res = await getCourseBySlug(
        slug,
        { includeRelations: true },
        { headers: { Cookie: cookie } }
      );
      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to fetch course');
      }
      return res.data;
    },
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <BackdropGradient
        container="-z-10 fixed inset-0 overflow-hidden pointer-events-none"
        className="top-10 left-10 h-[420px] w-[420px] opacity-30"
      />
      <Navbar showMenu={false} />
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
      <Footer />
    </HydrationBoundary>
  );
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{
    slug: string;
  }>;
}): Promise<Metadata> {
  const hdrs = await headers();
  const course = await getCourseBySlug(
    (await params).slug,
    { includeRelations: true },
    { headers: { Cookie: hdrs.get('cookie') ?? '' } }
  );

  if (!course.success || !course.data) {
    return createMetadata({
      title: 'Learn. Grow. Succeed.',
      description: 'Explore this premium AI-powered course',
    });
  }

  return createMetadata({
    title: `Course: ${course.data.title}`,
    description:
      course.data.subtitle || 'Explore this premium AI-powered course',
    openGraph: {
      title: `Course: ${course.data.title}`,
      description:
        course.data.subtitle || 'Premium AI-powered course on learnify',
      images: [
        {
          url: course.data.thumbnailUrl || '/og-image-1.png',
          width: 1200,
          height: 630,
          alt: `Course cover: ${course.data.title}`,
        },
      ],
    },
  });
}

export default CoursePage;
