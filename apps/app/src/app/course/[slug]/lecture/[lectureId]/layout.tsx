import { getCourseBySlug } from '@/services/course-service';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import LectureContainer from './_components/lecture-container';
import LectureNav from './_components/lecture-nav';

interface LectureLayoutProps {
  params: Promise<{
    lectureId: string;
    slug: string;
  }>;
}

export default async function LectureLayout({ params }: LectureLayoutProps) {
  const { lectureId, slug } = await params;

  const queryClient = new QueryClient();

  await queryClient.prefetchQuery({
    queryKey: ['course', slug],
    queryFn: async () => {
      const res = await getCourseBySlug(slug, { includeRelations: true });
      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to fetch course');
      }
      return res.data;
    },
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LectureNav slug={slug} />
      <LectureContainer initialLectureId={lectureId} slug={slug} />
    </HydrationBoundary>
  );
}
