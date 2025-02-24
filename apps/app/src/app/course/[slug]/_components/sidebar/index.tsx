'use client';

import { useCourse } from '@/hooks/courses';
import { calculateDiscountPercentage } from '@/lib/utils';
import { Button } from '@learnify/design-system/components/ui/button';
import { cn } from '@learnify/design-system/lib/utils';
import Image from 'next/image';
import CourseIncludes from './course-includes';

interface CourseSidebarProps {
  slug: string;
  className?: string;
}

export function CourseSidebar({ slug, className }: CourseSidebarProps) {
  const { data, isLoading } = useCourse(slug);
  const course = data?.course;

  if (isLoading || !course) {
    return null;
  }

  const price = Number(course.price);
  const discountPrice = Number(course.discountPrice);
  const discountPercentage = calculateDiscountPercentage(price, discountPrice);

  const content = (
    <>
      {course.thumbnail?.url && (
        <div className="aspect-video w-full">
          <Image
            src={course.thumbnail.url}
            alt={course.title}
            width={380}
            height={215}
            className="object-cover"
            priority
          />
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
          <Button
            size="lg"
            className="w-full bg-gradient-to-r from-[#6e2fdc] to-[#af5bf7] font-bold text-lg text-white hover:from-[#6e2fdc]/95 hover:to-[#af5bf7]/95"
          >
            Enroll Now
          </Button>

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
    <div className="sticky top-32 z-10">
      <div className="pointer-events-none absolute inset-0">
        <div
          className={cn(
            'sticky top-8 w-full overflow-hidden rounded-xl border bg-black/30 opacity-40 shadow-xl blur-2xl',
            className
          )}
        >
          {content}
        </div>
      </div>

      <div className="relative z-10">
        <div
          className={cn(
            'sticky top-8 w-full overflow-hidden rounded-xl border bg-black/30',
            className
          )}
        >
          {content}
        </div>
      </div>
    </div>
  );
}
