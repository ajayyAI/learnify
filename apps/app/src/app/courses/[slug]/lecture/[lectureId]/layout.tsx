import LectureContainer from './_components/lecture-container';

interface LecturePageProps {
  params: Promise<{
    lectureId: string;
    slug: string;
  }>;
}

export default async function LecturePage({ params }: LecturePageProps) {
  const { lectureId, slug } = await params;

  return <LectureContainer initialLectureId={lectureId} slug={slug} />;
}
