import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import { getCourseStructure } from '@/services';
import { getQueryClient } from '@/utils/get-query-client';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import LoadingSkelton from './[lectureId]/_components/loading-skelton';

/**
 * Main lecture page that redirects to the first lecture
 */
export default async function LecturePage({
  params,
}: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cookie = (await headers()).get('cookie') ?? '';
  const queryClient = getQueryClient();

  // biome-ignore lint/suspicious/noImplicitAnyLet: <explanation>
  // biome-ignore lint/suspicious/noEvolvingTypes: <explanation>
  let res;
  try {
    res = await getCourseStructure(slug, { headers: { Cookie: cookie } });
  } catch (_) {
    return redirect(`/course/${slug}?error=failed-to-load-lectures`);
  }

  if (!res.success || !res.data) {
    return redirect(`/course/${slug}?error=failed-to-load-lectures`);
  }

  queryClient.setQueryData(COURSE_WATCHING_KEYS.structure(slug), res.data);

  const firstLessonId = res.data.chapters?.[0]?.lessons?.[0]?.id;
  if (!firstLessonId) {
    return redirect(`/course/${slug}`);
  }

  return (
    <>
      <LoadingSkelton />
      {redirect(`/course/${slug}/lecture/${firstLessonId}`)}
    </>
  );
}
