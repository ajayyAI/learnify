import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import {
  getCourseDetails,
  getCourseMetadata,
  getCourseStructure,
} from '@/services';
import { getQueryClient } from '@/utils/get-query-client';
import { TooltipProvider } from '@learnify/design-system/components/ui/tooltip';
import { createMetadata } from '@learnify/seo/metadata';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import LectureNav from './[lectureId]/_components/lecture-nav';

interface LectureLayoutProps {
  children: ReactNode;
  params: Promise<{
    slug: string;
  }>;
}

/**
 * Layout for the lecture section
 * Handles course data prefetching and provides the navigation header
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const hdrs = await headers();
  const cookie = hdrs.get('cookie') ?? '';

  const slug = (await params).slug;

  const course = await getCourseMetadata(slug, {
    headers: { Cookie: cookie },
  });

  if (!course.success || !course.data) {
    return createMetadata({
      title: 'Lecture',
      description: 'Continue learning with this premium course lecture',
    });
  }

  return createMetadata({
    title: `Lecture: ${course.data.title}`,
    description: `Continue learning "${course.data.title}" - Premium AI-powered course`,
    openGraph: {
      images: [
        {
          url: course.data.thumbnailUrl || '/og-image-1.png',
          width: 1200,
          height: 630,
          alt: course.data.title,
        },
      ],
    },
  });
}

export default async function LectureLayout({
  children,
  params,
}: LectureLayoutProps) {
  const { slug } = await params;

  const queryClient = getQueryClient();

  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';

  // Prefetch course metadata for the navigation bar
  await queryClient.prefetchQuery({
    queryKey: COURSE_WATCHING_KEYS.metadata(slug),
    queryFn: async () => {
      const res = await getCourseMetadata(slug, {
        headers: { Cookie: cookie },
      });
      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to fetch course metadata');
      }
      return res.data;
    },
  });

  // Prefetch course structure for faster navigation
  await queryClient.prefetchQuery({
    queryKey: COURSE_WATCHING_KEYS.structure(slug),
    queryFn: async () => {
      const res = await getCourseStructure(slug, {
        headers: { Cookie: cookie },
      });
      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to fetch course structure');
      }
      return res.data;
    },
  });

  // Prefetch course description for faster loading
  await queryClient.prefetchQuery({
    queryKey: COURSE_WATCHING_KEYS.details(slug),
    queryFn: async () => {
      const res = await getCourseDetails(slug, {
        headers: { Cookie: cookie },
      });
      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to fetch course details');
      }
      return res.data;
    },
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TooltipProvider>
        <div className="relative flex h-screen flex-col">
          {/* Navigation header */}
          <div className="flex-shrink-0">
            <LectureNav slug={slug} />
          </div>

          {/* Main content area */}
          <div className="relative flex flex-1 overflow-hidden">{children}</div>
        </div>
      </TooltipProvider>
    </HydrationBoundary>
  );
}
