import LectureContainer from './_components/lecture-container';

interface LectureLayoutProps {
  params: Promise<{
    lectureId: string;
    slug: string;
  }>;
}

export default async function LectureLayout({ params }: LectureLayoutProps) {
  const { lectureId, slug } = await params;

  return <LectureContainer initialLectureId={lectureId} slug={slug} />;
}
