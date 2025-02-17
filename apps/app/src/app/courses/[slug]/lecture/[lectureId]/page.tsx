import { onGetCourse, onGetLectureDetails } from '@/actions/course';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import LectureContainer from './_components/lecture-container';

interface LecturePageProps {
  params: Promise<{
    lectureId: string;
    slug: string;
  }>;
}

export default async function LecturePage({ params }: LecturePageProps) {
  const { lectureId, slug } = await params;
  const queryClient = new QueryClient();

  await queryClient.prefetchQuery({
    queryKey: ['lecture', lectureId],
    queryFn: () => onGetLectureDetails(lectureId),
  });
  await queryClient.prefetchQuery({
    queryKey: ['course', slug],
    queryFn: () => onGetCourse(slug),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LectureContainer initialLectureId={lectureId} slug={slug} />
    </HydrationBoundary>
  );
}
