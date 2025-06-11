'use client';

import { GradientButton } from '@/components/global/gradient-button';
import { useCourseBySlug, useCourseEnrollmentStatus } from '@/hooks/course';
import { useSessionContext } from '@/providers/session-provider';
import { getLastAccessedLessonId } from '@/services/course-watching-service';
import { CourseAccessStatus } from '@/types';
import { Loader2Icon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import PaymentButton from './_components/payment-button';

interface EnrollmentButtonProps {
  courseId: string;
  courseSlug: string;
  size?: 'sm' | 'lg' | 'default' | 'icon';
  className?: string;
}

/**
 * Client component that handles the enrollment/watch button
 * Uses progressive hydration to prevent hydration mismatches
 */
export function EnrollmentButton({
  courseId,
  courseSlug,
  size = 'lg',
  className = '',
}: EnrollmentButtonProps) {
  const router = useRouter();
  const [isHydrated, setIsHydrated] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const { isAuthenticated } = useSessionContext();

  // Mark component as hydrated after mount
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const { isLoading: isCourseLoading, data: course } = useCourseBySlug({
    slug: courseSlug,
    options: { includeRelations: false },
  });

  const { data: enrollmentData, isLoading: isEnrollmentLoading } =
    useCourseEnrollmentStatus(course?.id || '', {
      enabled: isHydrated,
      isAuthenticated,
      staleTime: isAuthenticated ? 30 * 1000 : 5 * 60 * 1000,
    });

  const isLoading =
    !isHydrated || isCourseLoading || (isAuthenticated && isEnrollmentLoading);

  if (isLoading) {
    return (
      <GradientButton
        size={size}
        className={`${className}`}
        disabled
        aria-label="Loading enrollment status"
      >
        <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
        Loading...
      </GradientButton>
    );
  }

  if (
    isAuthenticated &&
    enrollmentData?.accessStatus === CourseAccessStatus.ENROLLED
  ) {
    const handleWatchNow = async () => {
      if (isNavigating) return;

      try {
        setIsNavigating(true);
        const lessonId = await getLastAccessedLessonId(courseSlug);
        if (lessonId) {
          router.push(`/course/${courseSlug}/lecture/${lessonId}`);
        } else {
          // Fallback to the first lesson if no last accessed lesson is found
          router.push(`/course/${courseSlug}/lecture`);
        }
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error navigating to lesson:', error);
        // Fallback to the basic lecture URL if there's an error
        router.push(`/course/${courseSlug}/lecture`);
      } finally {
        setIsNavigating(false);
      }
    };

    return (
      <GradientButton
        size={size}
        className={className}
        onClick={handleWatchNow}
        disabled={isNavigating}
        aria-label={isNavigating ? 'Loading lesson...' : 'Watch course content'}
      >
        {isNavigating ? (
          <>
            <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
            Loading...
          </>
        ) : (
          'Watch Now'
        )}
      </GradientButton>
    );
  }

  // Otherwise, show Enroll Now button
  return (
    <PaymentButton
      courseId={courseId}
      courseSlug={courseSlug}
      size={size}
      className={className}
    >
      Enroll Now
    </PaymentButton>
  );
}
