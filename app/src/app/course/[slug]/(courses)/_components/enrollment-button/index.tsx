'use client';

import { GradientButton } from '@/components/global/gradient-button';
import { useCourseEnrollmentStatus } from '@/hooks/course';
import { useSessionContext } from '@/providers/session-provider';
import { getLastAccessedLessonId } from '@/services/course-watching-service';
import { CourseAccessStatus } from '@/types';
import { Loader2Icon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import PaymentButton from './_components/payment-button';

interface EnrollmentButtonProps {
  courseId: string;
  courseSlug: string;
  size?: 'sm' | 'lg' | 'default' | 'icon';
  className?: string;
}

/**
 * Optimized enrollment button with minimal loading states and smooth transitions
 * Uses smart caching and optimistic UI to provide the best user experience
 */
export function EnrollmentButton({
  courseId,
  courseSlug,
  size = 'lg',
  className = '',
}: EnrollmentButtonProps) {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);
  const { isAuthenticated, isPending: isAuthPending } = useSessionContext();

  // Only fetch enrollment status if user is authenticated
  const { data: enrollmentData, isLoading: isEnrollmentLoading } =
    useCourseEnrollmentStatus(courseId, {
      enabled: isAuthenticated && !!courseId,
      isAuthenticated,
      staleTime: 2 * 60 * 1000, // 2 minutes cache
      refetchOnWindowFocus: false, // Reduce unnecessary refetches
    });

  // Show loading button during initial auth check
  if (isAuthPending) {
    return (
      <GradientButton
        size={size}
        className={className}
        disabled={true}
        aria-label="Loading..."
      >
        <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
        Loading...
      </GradientButton>
    );
  }

  // Handle watch now functionality for enrolled users
  const handleWatchNow = async () => {
    if (isNavigating) return;

    try {
      setIsNavigating(true);
      const lessonId = await getLastAccessedLessonId(courseSlug);
      if (lessonId) {
        router.push(`/course/${courseSlug}/lecture/${lessonId}`);
      } else {
        router.push(`/course/${courseSlug}/lecture`);
      }
    } catch (error) {
      // biome-ignore  lint/suspicious/noConsole: no
      console.error('Error navigating to lesson:', error);
      router.push(`/course/${courseSlug}/lecture`);
    } finally {
      setIsNavigating(false);
    }
  };

  // For authenticated users who are enrolled, show watch button
  if (
    isAuthenticated &&
    enrollmentData?.accessStatus === CourseAccessStatus.ENROLLED
  ) {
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

  // For authenticated users still loading enrollment status, show subtle loading state
  if (isAuthenticated && isEnrollmentLoading && !enrollmentData) {
    return (
      <GradientButton
        size={size}
        className={className}
        disabled={true}
        aria-label="Checking enrollment status..."
      >
        <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
        Loading...
      </GradientButton>
    );
  }

  // Default: Show enroll button (for unauthenticated or not enrolled users)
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
