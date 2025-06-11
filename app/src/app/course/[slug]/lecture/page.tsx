import { getLastAccessedLessonId } from '@/services';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

/**
 * Helper function to get the lesson ID to redirect to
 */
async function getLessonId(slug: string) {
  try {
    const cookie = (await headers()).get('cookie') ?? '';
    const headersObj = { headers: { Cookie: cookie } };

    const lessonId = await getLastAccessedLessonId(slug, headersObj);
    return { lessonId, error: null };
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: Error logging
    console.error('Error in getLessonId:', error);
    return { lessonId: null, error: 'failed-to-load-lectures' };
  }
}
/**
 * Main lecture page that redirects to the user's last accessed lesson or first lesson
 */
export default async function LecturePage({
  searchParams,
  params,
}: {
  searchParams: Promise<{ error?: string }>;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { error: errorParam } = await searchParams;

  // If there's an error parameter, throw an error that will be caught by the error boundary
  if (errorParam) {
    throw new Error(errorParam);
  }

  // Otherwise, try to get the lesson ID and redirect
  const { lessonId, error } = await getLessonId(slug);

  if (lessonId) {
    redirect(`/course/${slug}/lecture/${lessonId}`);
  }

  // If no lesson ID was found, redirect with error
  redirect(`/course/${slug}/lecture?error=${error || 'no-valid-lesson-found'}`);
}
