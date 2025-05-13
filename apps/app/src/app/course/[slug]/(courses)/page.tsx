import BackdropGradient from '@/components/global/backdrop-gradient';
import { Footer } from '@/components/global/footer';
import Navbar from '@/components/global/navbar';
import { COURSE_KEYS, ENROLLMENT_STATUS_KEYS } from '@/constants/queries';
import {
  getCourseBySlug,
  getCourseEnrollmentStatus,
} from '@/services/course-service';
import { getQueryClient } from '@/utils/get-query-client';
import { createMetadata } from '@learnify/seo/metadata';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { cache } from 'react';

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

// Cache the query client creation to avoid recreating it for each request
const getQueryClientCached = cache(() => getQueryClient());

// Cache the prefetch function to avoid duplicate fetches
const prefetchCourseData = cache(async (slug: string, cookie: string) => {
  const queryClient = getQueryClientCached();
  const courseQueryKey = COURSE_KEYS.bySlugDetail(slug);

  // Prefetch course data for client-side use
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
    // Set staleTime to match our server-side cache duration (5 minutes)
    staleTime: 5 * 60 * 1000,
  });

  // Get the course data to extract the ID for enrollment status
  const courseData = queryClient.getQueryData<{ id: string }>(courseQueryKey);

  // If we have a course ID, also prefetch the enrollment status
  if (courseData?.id) {
    // TODO: if only user is authenticated then only prefetch the enrollment status
    await queryClient.prefetchQuery({
      queryKey: ENROLLMENT_STATUS_KEYS.detail(courseData.id),
      queryFn: async () => {
        try {
          const res = await getCourseEnrollmentStatus(courseData.id, {
            headers: { Cookie: cookie },
          });
          if (!res.success || !res.data) {
            return { accessStatus: 'NOT_ENROLLED' };
          }
          return res.data;
        } catch (_) {
          // Default to not enrolled on error (underscore indicates intentionally unused variable)
          return { accessStatus: 'NOT_ENROLLED' };
        }
      },
      // Shorter stale time for user-specific data
      staleTime: 60 * 1000, // 1 minute
    });
  }

  return queryClient;
});

const CoursePage = async ({ params }: CoursePageProps) => {
  const { slug } = await params;
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';

  // Use the cached prefetch function
  const queryClient = await prefetchCourseData(slug, cookie);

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

// Cache the metadata generation to avoid duplicate fetches
const getCourseMetadata = cache(async (slug: string, cookie: string) => {
  const course = await getCourseBySlug(
    slug,
    { includeRelations: true },
    { headers: { Cookie: cookie } }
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
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{
    slug: string;
  }>;
}): Promise<Metadata> {
  const hdrs = await headers();
  const slug = (await params).slug;
  const cookie = hdrs.get('cookie') ?? '';

  // Use the cached metadata function
  return getCourseMetadata(slug, cookie);
}

export default CoursePage;
