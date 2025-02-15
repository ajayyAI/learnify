'use client';

import { RatingStars } from '@/components/global/rating-star';
import { useCourses } from '@/hooks/courses';
import { truncateString } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import Image from 'next/image';
import Link from 'next/link';

const CourseList = () => {
  const { data } = useCourses();
  if (!data || data.status !== 200) return null;

  return data.courses?.map(
    ({
      id,
      slug,
      thumbnail,
      title,
      subtitle,
      rating,
      price,
      discountPrice,
      instructors,
      reviews,
    }) => (
      <Link href={`/courses/${slug}`} key={id} className="block">
        <Card className="min-h-[320px] w-full overflow-hidden rounded-lg border bg-themeGray/30 shadow-md transition-shadow duration-300 hover:bg-themeGray/50 hover:shadow-lg">
          <div className="relative aspect-video w-full">
            <Image
              src={thumbnail?.url || ''}
              alt={title}
              fill
              className="object-cover"
              priority
            />
          </div>
          <CardContent className="flex h-[calc(100%-8rem)] flex-col justify-between p-3">
            <div>
              <CardHeader className="p-0">
                <CardTitle className="font-semibold text-base text-white">
                  {truncateString(title)}
                </CardTitle>
              </CardHeader>
              <p className="mt-1 line-clamp-2 text-gray-300 text-xs">
                {truncateString(subtitle)}
              </p>
            </div>
            <div>
              <div className="mt-2 flex items-center">
                <RatingStars rating={rating} reviews={reviews || 0} />
              </div>
              <div className="mt-2 flex items-center">
                <span className="font-bold text-lg text-white">
                  &#x20B9;
                  {discountPrice && price > discountPrice
                    ? discountPrice
                    : price}
                </span>
                {discountPrice && price > discountPrice && (
                  <span className="ml-1 text-gray-500 text-xs line-through">
                    &#x20B9;{price}
                  </span>
                )}
              </div>
              <div>
                <span className="text-gray-400 text-xs">
                  By{' '}
                  {instructors?.[0]?.instructor?.name || 'Unknown Instructor'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    )
  );
};

export default CourseList;
