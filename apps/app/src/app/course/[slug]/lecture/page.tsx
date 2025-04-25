import { getCourseWatchingData } from '@/services/course-watching-service';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

/**
 * Lecture index page
 * Redirects to the first available lecture in the course
 */
export default async function LecturePage({
  params,
}: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  // Get cookies for authentication
  const cookieStore = cookies();
  const cookieString = (await cookieStore)
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');

  // Fetch course watching data server-side
  const res = await getCourseWatchingData(slug, {
    headers: { Cookie: cookieString },
  });

  if (!res.success || !res.data) {
    throw new Error(res.error || 'Failed to fetch course');
  }

  const data = res.data;
  const firstLectureId = data.chapters.flatMap((ch) => ch.lessons)[0]?.id;

  if (!firstLectureId) {
    // If no lessons are found, redirect to the course page
    redirect(`/course/${slug}`);
  }

  // Redirect to the first lesson
  redirect(`/course/${slug}/lecture/${firstLectureId}`);
}
