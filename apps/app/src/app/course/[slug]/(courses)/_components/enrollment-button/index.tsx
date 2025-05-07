'use client';

import { GradientButton } from '@/components/global/gradient-button';
import { useCourseBySlug } from '@/hooks/course';
import { CourseAccessStatus, type TransformedCourse } from '@learnify/types';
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

  // Mark component as hydrated after mount
  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // Fetch course data to check enrollment status
  const { data: course, isLoading } = useCourseBySlug({
    slug: courseSlug,
    options: { includeRelations: true },
  });

  // Show loading state until hydration is complete
  if (!isHydrated || isLoading) {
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

  // If user is enrolled, show Watch Now button
  if (
    (course as TransformedCourse).accessStatus === CourseAccessStatus.ENROLLED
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
