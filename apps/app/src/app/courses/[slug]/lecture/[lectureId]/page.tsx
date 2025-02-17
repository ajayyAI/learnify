import { onGetCourse, onGetLectureDetails } from '@/actions/course';
import {
  HydrationBoundary,
  QueryClient,
  dehydrate,
} from '@tanstack/react-query';
import { LectureSidebar } from './_components/sidebar';
import { VideoPlayer } from './_components/video-player';

interface LecturePageProps {
  params: Promise<{
    lectureId: string;
    slug: string;
  }>;
}

const LecturePage = async ({ params }: LecturePageProps) => {
  const client = new QueryClient();
  const { lectureId, slug } = await params;

  await client.prefetchQuery({
    queryKey: ['lecture', lectureId],
    queryFn: () => onGetLectureDetails(lectureId),
  });

  await client.prefetchQuery({
    queryKey: ['course', slug],
    queryFn: () => onGetCourse(slug),
  });

  return (
    <HydrationBoundary state={dehydrate(client)}>
      <div className="flex h-screen flex-col lg:flex-row">
        <div className="w-full lg:w-[80%]">
          <VideoPlayer lectureId={lectureId} />
        </div>
        <div className="h-full w-full overflow-y-auto border-l lg:w-[20%]">
          <LectureSidebar slug={slug} activeLectureId={lectureId} />
        </div>
      </div>
    </HydrationBoundary>
  );
};

export default LecturePage;
