import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import { getCourseMetadata, getCourseStructure } from '@/services';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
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
export default async function LectureLayout({
  children,
  params,
}: LectureLayoutProps) {
  const { slug } = await params;

  const queryClient = new QueryClient();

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

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="relative flex flex-col">
        <LectureNav slug={slug} />
        {children}
      </div>
    </HydrationBoundary>
  );
}
