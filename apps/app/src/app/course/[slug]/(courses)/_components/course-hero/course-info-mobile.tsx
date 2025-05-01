'use client';

import { GlassModal } from '@/components/global/glass-modal';
import { GradientButton } from '@/components/global/gradient-button';
import { VideoPlayer } from '@/components/global/video-player';
import { PlayCircle } from '@/icons';
import { calculateDiscountPercentage } from '@/lib/utils';
import { Badge } from '@learnify/design-system/components/ui/badge';
import {
  type Course,
  CourseAccessStatus,
  type TransformedCourse,
} from '@learnify/types';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { PaymentButton } from '../payment-button';
import CourseIncludes from '../sidebar/course-includes';

interface MobileCourseInfoProps {
  course: Course | TransformedCourse;
}

export const MobileCourseInfo = ({ course }: MobileCourseInfoProps) => {
  const router = useRouter();

  const discountPercentage = calculateDiscountPercentage(
    Number(course.price),
    Number(course.salePrice)
  );

  return (
    <div className="mb-8 space-y-6 lg:hidden">
      {course.thumbnailUrl && (
        <div className="relative aspect-video w-full overflow-hidden rounded-xl">
          <Image
            src={course.thumbnailUrl || ''}
            alt={course.title}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority
          />
          {course.promoVideo?.muxPlaybackId && (
            <GlassModal
              trigger={
                <button
                  type="button"
                  className="absolute inset-0 flex items-center justify-center transition"
                >
                  <PlayCircle className="h-14 w-14 text-gray-100" />
                </button>
              }
              title="Course Preview"
              description={course.title}
              className="p-4 sm:p-6 md:max-w-3xl md:p-8 lg:max-w-4xl lg:p-10"
            >
              <div
                style={{
                  width: '100%',
                  paddingTop: '56.25%',
                  position: 'relative',
                }}
              >
                <VideoPlayer
                  playbackId={course.promoVideo.muxPlaybackId}
                  title={course.title}
                  autoPlay
                  muted
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                  }}
                />
              </div>
            </GlassModal>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Badge variant="secondary">{course.category?.name}</Badge>
        <h1 className="font-bold text-2xl text-white">{course.title}</h1>
        <p className="text-gray-300">{course.subtitle}</p>
      </div>

      <div className="flex items-center gap-2">
        {course.salePrice ? (
          <>
            <span className="font-bold text-3xl text-white">
              ₹{course.salePrice}
            </span>
            {course.price &&
              Number(course.price) > Number(course.salePrice) && (
                <>
                  <span className="text-gray-400 text-lg line-through">
                    ₹{course.price}
                  </span>
                  <span className="rounded-full bg-purple-600 px-2 py-1 font-bold text-sm text-white">
                    {discountPercentage}% off
                  </span>
                </>
              )}
          </>
        ) : (
          <span className="font-bold text-3xl text-white">₹{course.price}</span>
        )}
      </div>

      {(course as TransformedCourse).accessStatus ===
      CourseAccessStatus.ENROLLED ? (
        <GradientButton
          size="lg"
          className="text-xl"
          onClick={() => {
            router.push(`/course/${course.slug}/lecture`);
          }}
        >
          Watch Now
        </GradientButton>
      ) : (
        <PaymentButton
          courseId={course.id}
          courseSlug={typeof course.slug === 'string' ? course.slug : ''}
          size="lg"
          className="w-full text-lg"
        >
          Enroll Now
        </PaymentButton>
      )}

      <CourseIncludes course={course} />
    </div>
  );
};
