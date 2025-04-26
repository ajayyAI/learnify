import { redirect } from 'next/navigation';

export default async function LecturePage({
  params,
}: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(`/course/${slug}`);
}
