import { COURSE_WATCHING_KEYS } from '@/constants/queries';
import { getCourseStructure } from '@/services';
import { QueryClient } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function LecturePage({
  params,
}: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';

  // Create a query client for server-side data fetching
  const queryClient = new QueryClient();

  try {
    // Fetch course structure using the standardized query key
    const res = await getCourseStructure(slug, { headers: { Cookie: cookie } });

    // Cache the result for client-side use
    queryClient.setQueryData(COURSE_WATCHING_KEYS.structure(slug), res.data);

    if (!res.success || !res.data) {
      throw new Error(res.error || 'Failed to fetch course structure');
    }

    // Find the first available lesson
    const firstLessonId = res.data.chapters?.[0]?.lessons?.[0]?.id;

    if (!firstLessonId) {
      // No lessons available, redirect to course page
      redirect(`/course/${slug}`);
    }

    // Redirect to the first lesson
    redirect(`/course/${slug}/lecture/${firstLessonId}`);
  } catch (_) {
    // Handle errors by redirecting to course page with error parameter
    // This allows the course page to display an appropriate error message
    redirect(`/course/${slug}?error=failed-to-load-lectures`);
  }
}
