'use client';

import { GradientButton } from '@/components/global/gradient-button';
import { useCourseBySlug, useCourseEnrollmentStatus } from '@/hooks/course';
import { useSession } from '@/lib/auth-client';
import { CourseAccessStatus } from '@learnify/types';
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
  const { data: session, isPending: sessionPending } = useSession();

  // Determine if user is authenticated
  const isAuthenticated = sessionPending ? false : Boolean(session?.user);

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
    return (
      <GradientButton
        size={size}
        className={className}
        onClick={() => {
          router.push(`/course/${courseSlug}/lecture`);
        }}
        aria-label="Watch course content"
      >
        Watch Now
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
