import LectureViewer from './_components/lecture-viewer';

interface LecturePageProps {
  params: Promise<{
    slug: string;
    lectureId: string;
  }>;
}

export default async function LecturePage({ params }: LecturePageProps) {
  const { slug, lectureId } = await params;

  return <LectureViewer slug={slug} initialLectureId={lectureId} />;
}
