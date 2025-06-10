'use client';

import { GlassModal } from '@/components/global/glass-modal';
import { VideoPlayer } from '@/components/global/video-player';
import { Skeleton } from '@/components/ui/skeleton';
import { useCourseBySlug } from '@/hooks/course';
import { PlayCircle } from '@/icons';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { useState } from 'react';
import { EnrollmentButton } from '../enrollment-button';
import { CouponForm } from './coupon-form';
import CourseIncludes from './course-includes';

interface CourseSidebarProps {
  slug: string;
  className?: string;
}

interface AppliedCoupon {
  code: string;
  discount: number;
  discountType: 'percentage' | 'fixed';
  description?: string;
}

export function CourseSidebar({ slug, className }: CourseSidebarProps) {
  const { data: course, isLoading } = useCourseBySlug({
    slug,
    options: { includeRelations: true },
  });

  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(
    null
  );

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
          <div className="space-y-3">
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-4 w-full rounded-md" />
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
      <div className="sticky top-24 z-10">
        <div className="pointer-events-none absolute inset-0">
          <div
            className={cn(
              'sticky top-24 w-full overflow-hidden rounded-xl border bg-black/30 opacity-40 shadow-xl blur-2xl',
              className
            )}
          >
            {skeletonContent}
          </div>
        </div>

        <div className="relative z-10">
          <div
            className={cn(
              'sticky top-24 w-full overflow-hidden rounded-xl border bg-black/30',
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

  // Calculate the overall discount percentage (from original price to final price)
  const calculateDiscountPercentage = (original: number, final: number) => {
    if (original <= 0 || original <= final) return 0;
    return Math.round(((original - final) / original) * 100);
  };

  // Calculate final price with coupon
  const calculateFinalPrice = () => {
    // Start with the base price (either original or discounted)
    let finalPrice = discountPrice || price;

    // Apply coupon discount if available
    if (appliedCoupon) {
      if (appliedCoupon.discountType === 'percentage') {
        finalPrice *= 1 - appliedCoupon.discount / 100;
      } else {
        finalPrice = Math.max(0, finalPrice - appliedCoupon.discount);
      }
    }

    return Math.round(finalPrice);
  };

  const finalPrice = calculateFinalPrice();
  const couponDiscount = Math.max(0, (discountPrice || price) - finalPrice);
  const discountPercentage = calculateDiscountPercentage(price, finalPrice);

  const handleApplyCoupon = (coupon: AppliedCoupon) => {
    setAppliedCoupon(coupon);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
  };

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
        <div className="mb-6 space-y-3">
          {/* Main Price */}
          <div className="flex items-baseline gap-2">
            <span className="font-bold text-3xl text-white">₹{finalPrice}</span>
            {price > finalPrice && (
              <>
                <span className="text-gray-400 text-lg line-through">
                  ₹{price}
                </span>
                <span className="ml-1 rounded-full bg-purple-600 px-2 py-1 font-bold text-white text-xs">
                  {discountPercentage}% OFF
                </span>
              </>
            )}
          </div>

          {/* Coupon Applied Message */}
          {appliedCoupon && (
            <div className="flex items-center gap-2 text-sm">
              <span className="inline-flex items-center rounded-full bg-green-600/20 px-2 py-0.5 text-green-400">
                Coupon Applied: {appliedCoupon.code} (Save ₹{couponDiscount})
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="ml-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-gray-200/70 hover:bg-gray-300/70"
                  aria-label="Remove coupon"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#6B7280"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    role="img"
                    aria-label="Remove coupon"
                  >
                    <title>Remove coupon</title>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </span>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <EnrollmentButton
            courseId={course.id}
            courseSlug={slug}
            size="lg"
            className="text-xl"
          />

          <CouponForm
            onApplyCoupon={handleApplyCoupon}
            onRemoveCoupon={handleRemoveCoupon}
            appliedCoupon={appliedCoupon}
          />
        </div>

        <hr className="my-6 border-gray-800" />

        <CourseIncludes course={course} />
      </div>
    </>
  );

  return (
    <div className="sticky top-24 z-10">
      <div className="pointer-events-none absolute inset-0">
        <div
          className={cn(
            'sticky top-24 w-full overflow-hidden rounded-xl border bg-black/30 opacity-40 shadow-xl blur-2xl',
            className
          )}
        >
          {content}
        </div>
      </div>

      <div className="relative z-10">
        <div
          className={cn(
            'sticky top-24 w-full overflow-hidden rounded-xl border bg-black/30',
            className
          )}
        >
          {content}
        </div>
      </div>
    </div>
  );
}
