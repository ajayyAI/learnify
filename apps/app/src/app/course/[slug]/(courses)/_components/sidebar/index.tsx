'use client';

import { GlassModal } from '@/components/global/glass-modal';
import { GradientButton } from '@/components/global/gradient-button';
import { VideoPlayer } from '@/components/global/video-player';
import { useCourseBySlug } from '@/hooks/course';
import { PlayCircle } from '@/icons';
import { calculateDiscountPercentage } from '@/lib/utils';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { cn } from '@learnify/design-system/lib/utils';
import { CourseAccessStatus, type TransformedCourse } from '@learnify/types';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { PaymentButton } from '../payment-button';
import CourseIncludes from './course-includes';

interface CourseSidebarProps {
  slug: string;
  className?: string;
}

export function CourseSidebar({ slug, className }: CourseSidebarProps) {
  const router = useRouter();

  const { data: course, isLoading } = useCourseBySlug({
    slug,
    options: { includeRelations: false },
  });

  if (isLoading || !course) {
    const skeletonContent = (
      <>
        <Skeleton className="aspect-video w-full" />
        <div className="space-y-6 p-6">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-6 w-16 rounded-md" />
            <Skeleton className="h-6 w-12 rounded-full" />
          </div>
          <Skeleton className="h-12 w-full rounded-md" />
          <div className="flex flex-row items-center justify-center gap-2">
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-20 rounded-md" />
          </div>
          <Skeleton className="h-1 w-full rounded-full" />
          <div className="space-y-3">
            <Skeleton className="h-6 w-48 rounded-md" />
            {new Array(5).fill(0).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-4 w-4 rounded-full" />
                <Skeleton className="h-4 w-full rounded-md" />
              </div>
            ))}
          </div>
        </div>
      </>
    );

    return (
      <div className="sticky top-14 z-10">
        <div className="pointer-events-none absolute inset-0">
          <div
            className={cn(
              'sticky top-14 w-full overflow-hidden rounded-xl border bg-black/30 opacity-40 shadow-xl blur-2xl',
              className
            )}
          >
            {skeletonContent}
          </div>
        </div>

        <div className="relative z-10">
          <div
            className={cn(
              'sticky top-14 w-full overflow-hidden rounded-xl border bg-black/30',
              className
            )}
          >
            {skeletonContent}
          </div>
        </div>
      </div>
    );
  }

  const price = Number(course.price);
  const discountPrice = Number(course.salePrice);
  const discountPercentage = calculateDiscountPercentage(price, discountPrice);

  const content = (
    <>
      {course.thumbnailUrl && (
        <div className="relative aspect-video w-full overflow-hidden">
          <Image
            src={course.thumbnailUrl || ''}
            alt={course.title}
            width={330}
            height={186}
            className="h-full w-full object-cover"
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
                  playbackId={course.promoVideo?.muxPlaybackId}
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

      <div className="p-6">
        <div className="mb-6">
          <div className="flex items-center gap-2">
            <span className="font-bold text-3xl text-white">
              ₹{discountPrice}
            </span>
            {price > discountPrice && (
              <span className="text-gray-400 text-lg line-through">
                ₹{price}
              </span>
            )}
            {price > discountPrice && (
              <span className="rounded-full bg-purple-600 px-2 py-1 font-bold text-sm text-white">
                {discountPercentage}% off
              </span>
            )}
          </div>
        </div>

        <div className="space-y-4">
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
              courseSlug={slug}
              size="lg"
              className="text-xl"
            >
              Enroll Now
            </PaymentButton>
          )}

          <div className="flex flex-row items-center justify-center gap-2">
            <input
              type="text"
              placeholder="Coupon Code"
              className="w-full rounded-md border p-2"
            />
            <Button variant="default" className="h-full">
              Apply
            </Button>
          </div>
        </div>

        <hr className="my-6 border-gray-800" />

        <CourseIncludes course={course} />
      </div>
    </>
  );

  return (
    <div className="sticky top-14 z-10">
      <div className="pointer-events-none absolute inset-0">
        <div
          className={cn(
            'sticky top-14 w-full overflow-hidden rounded-xl border bg-black/30 opacity-40 shadow-xl blur-2xl',
            className
          )}
        >
          {content}
        </div>
      </div>

      <div className="relative z-10">
        <div
          className={cn(
            'sticky top-14 w-full overflow-hidden rounded-xl border bg-black/30',
            className
          )}
        >
          {content}
        </div>
      </div>
    </div>
  );
}
