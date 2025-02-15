'use client';

import { calculateDiscountPercentage } from '@/lib/utils';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import type { TCourse } from '@learnify/types';
import Image from 'next/image';
import CourseIncludes from '../sidebar/course-includes';

interface MobileCourseInfoProps {
  course: TCourse;
}

export const MobileCourseInfo = ({ course }: MobileCourseInfoProps) => {
  const discountPercentage = calculateDiscountPercentage(
    Number(course.price),
    Number(course.discountPrice)
  );

  return (
    <div className="mb-8 space-y-6 lg:hidden">
      {course.thumbnail?.url && (
        <div className="aspect-video overflow-hidden rounded-xl">
          <Image
            src={course.thumbnail.url}
            alt={course.title}
            width={800}
            height={450}
            className="w-full object-cover"
            priority
          />
        </div>
      )}

      <div className="space-y-2">
        <Badge variant="secondary">{course.category?.name}</Badge>
        <h1 className="font-bold text-2xl text-white">{course.title}</h1>
        <p className="text-gray-300">{course.subtitle}</p>
      </div>

      <div className="flex items-center gap-2">
        {course.discountPrice ? (
          <>
            <span className="font-bold text-3xl text-white">
              ₹{course.discountPrice}
            </span>
            {course.price && course.price > course.discountPrice && (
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

      <Button
        size="lg"
        className="w-full bg-gradient-to-r from-[#6e2fdc] to-[#af5bf7] font-bold text-lg text-white hover:from-[#6e2fdc]/95 hover:to-[#af5bf7]/95"
      >
        Enroll Now
      </Button>

      <CourseIncludes course={course} />
    </div>
  );
};
