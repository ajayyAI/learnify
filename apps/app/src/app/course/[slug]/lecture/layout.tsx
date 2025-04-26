import { getCourseMetadata } from '@/services/course-watching-service';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import { cookies } from 'next/headers';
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

  // Get cookies for authentication
  const cookieStore = cookies();
  const cookieString = (await cookieStore)
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join('; ');

  // Prefetch course metadata for the navigation bar
  await queryClient.prefetchQuery({
    queryKey: ['course-metadata', slug],
    queryFn: async () => {
      try {
        return await getCourseMetadata(slug, {
          headers: {
            Cookie: cookieString,
          },
        });
      } catch (_error) {
        throw new Error('Failed to fetch course metadata');
      }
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
