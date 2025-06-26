import { getAllCategories } from '@/services/category-service';
import { getAdminCourseById } from '@/services/course-admin-service';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Suspense } from 'react';
import { CourseEditLayoutClient } from './_components/shared/course-edit';

interface CourseEditPageProps {
  params: Promise<{ courseId: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Edit Course - Course Management',
    description: 'Edit course information and content',
  };
}

export default async function CourseEditPage({ params }: CourseEditPageProps) {
  const { courseId } = await params;

  const queryClient = getQueryClient();
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: ['admin', 'categories'],
      queryFn: async () => {
        const resp = await getAllCategories(undefined, { cookie });
        if (!resp.success || !resp.data) {
          throw new Error(resp.error ?? 'Failed to fetch categories');
        }
        return resp.data.items;
      },
    }),
    queryClient.prefetchQuery({
      queryKey: ['admin', 'courses', courseId],
      queryFn: async () => {
        const resp = await getAdminCourseById(courseId, { cookie });
        if (!resp.success || !resp.data) {
          throw new Error(resp.error ?? 'Failed to fetch course details');
        }
        return resp.data;
      },
    }),
  ]);

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <Suspense fallback={<div>Loading course editor...</div>}>
        <CourseEditLayoutClient courseId={courseId} />
      </Suspense>
    </HydrationBoundary>
  );
}
