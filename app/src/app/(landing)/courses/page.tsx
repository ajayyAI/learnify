import BackdropGradient from '@/components/global/backdrop-gradient';
import { COURSE_KEYS } from '@/constants/queries';
import { createMetadata } from '@/lib/seo/metadata';
import { getAllCourses } from '@/services/course-service';
import { type Course, PublishStatus } from '@/types';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CourseList from './_components/course-list';

export const metadata: Metadata = createMetadata({
  title: 'Browse Courses',
  description:
    'Explore our collection of AI-powered courses to upskill your career',
  openGraph: {
    images: [
      {
        url: '/og-image-1.png',
        width: 1200,
        height: 630,
        alt: 'Learnify Courses',
      },
    ],
  },
});

const CoursesPage = async () => {
  const client = getQueryClient();
  const params = { status: PublishStatus.PUBLISHED };
  const coursesPrefetchKey = [...COURSE_KEYS.lists(), params];
  await client.prefetchQuery({
    queryKey: coursesPrefetchKey,
    queryFn: async () => {
      const response = await getAllCourses(params);
      if (
        !response.success ||
        !response.data ||
        response.data.items.length === 0
      ) {
        throw new Error('No courses found');
      }
      return {
        courses: response.data.items,
        pagination: response.data.pagination,
      };
    },
  });

  const queryData = client.getQueryData(coursesPrefetchKey);

  if (
    !queryData ||
    (queryData as { courses: Course[] }).courses?.length === 0
  ) {
    notFound();
  }

  return (
    <HydrationBoundary state={dehydrate(client)}>
      <BackdropGradient
        container="fixed inset-0 overflow-hidden -z-10"
        className="mt-10 ml-10 h-[420px] w-[420px] opacity-30"
      />
      <CourseList />
    </HydrationBoundary>
  );
};

export default CoursesPage;
