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

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LectureContainer initialLectureId={lectureId} slug={slug} />
    </HydrationBoundary>
  );
}
