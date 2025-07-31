'use client';

import { VideoPlayer } from '@/components/global/video-player';
import { Badge } from '@/components/ui/badge';
import { VideoModal } from '@/components/ui/video-modal';
import { PlayCircle } from '@/icons';
import type { Course, TransformedCourse } from '@/types';
import { calculateDiscountPercentage } from '@/utils';
import Image from 'next/image';
import { EnrollmentButton } from '../enrollment-button';
import CourseIncludes from '../sidebar/course-includes';

interface MobileCourseInfoProps {
  course: Course | TransformedCourse;
}

export const MobileCourseInfo = ({ course }: MobileCourseInfoProps) => {
  const discountPercentage = calculateDiscountPercentage(
    Number(course.price),
    Number(course.salePrice)
  );

  return (
    <div className="mb-8 space-y-6 lg:hidden">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl">
        <Image
          src={course.thumbnailUrl || '/images/course-placeholder.jpg'}
          alt={course.title}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
          priority
        />
        {course.promoVideo?.muxPlaybackId && (
          <VideoModal
            trigger={
              <button
                type="button"
                className="absolute inset-0 flex items-center justify-center transition hover:bg-black/20"
              >
                <PlayCircle className="h-14 w-14 text-gray-100 transition-transform hover:scale-110" />
              </button>
            }
            title="Course Preview"
            description={course.title}
            animationStyle="from-center"
          >
            <VideoPlayer
              playbackId={course.promoVideo.muxPlaybackId}
              title={course.title}
              autoPlay
              muted
              style={{
                width: '100%',
                height: '100%',
              }}
            />
          </VideoModal>
        )}
      </div>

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

      <EnrollmentButton
        courseId={course.id}
        courseSlug={typeof course.slug === 'string' ? course.slug : ''}
        size="lg"
        className="w-full text-lg"
      />

      <CourseIncludes course={course} />
    </div>
  );
};
