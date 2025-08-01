import ProgressiveImage from '@/components/global/progressive-image';
import { RatingStars } from '@/components/global/rating-star';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Course } from '@/types';
import Link from 'next/link';

const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
};

const CourseCard = ({ course }: { course: Course }) => {
  const originalPrice = course.price;
  const salePriceNum = course.salePrice ? Number(course.salePrice) : 0;
  const hasSale = salePriceNum > 0 && salePriceNum < originalPrice;
  const formattedOriginal = formatCurrency(originalPrice);
  const formattedSale = hasSale ? formatCurrency(salePriceNum) : null;
  const firstInstructor = course.instructors?.[0]?.instructor;

  return (
    <Link href={`/course/${course.slug}`} className="block cursor-pointer">
      <Card className="group min-h-[320px] w-full overflow-hidden rounded-lg border bg-themeGray/30 shadow-md transition-all duration-300 hover:bg-themeGray/50 hover:shadow-lg">
        <div className="relative aspect-video w-full overflow-hidden">
          <ProgressiveImage
            src={course.thumbnailUrl || '/images/course-placeholder.jpg'}
            alt={course.title}
            fillContainer
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority
            className="transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        </div>
        <CardContent className="flex h-[calc(100%-8rem)] flex-col justify-between p-3">
          <div>
            <CardHeader className="p-0">
              <CardTitle
                className="overflow-hidden break-normal font-semibold text-white text-xl"
                style={{
                  display: '-webkit-box',
                  WebkitBoxOrient: 'vertical',
                  WebkitLineClamp: 2,
                  textOverflow: 'ellipsis',
                }}
              >
                {course.title}
              </CardTitle>
            </CardHeader>
            <div className="mt-2 flex flex-col">
              <span className="text-gray-400 text-xs">
                By {firstInstructor?.name ?? 'Unknown Instructor'}
              </span>
            </div>
            <div className="mt-2 flex items-center">
              <span className="mr-1 font-medium text-md text-white">
                {course.averageRating.toFixed(1)}
              </span>
              <RatingStars
                rating={course.averageRating || 0}
                reviews={course.reviewCount || 0}
                className="space-x-0.5"
              />
            </div>

            <div className="mt-2 flex items-center">
              {hasSale && formattedSale ? (
                <span className="flex items-baseline">
                  <span className="mr-2 font-semibold text-primary-400">
                    {formattedSale}
                  </span>
                  <span className="text-gray-400 line-through">
                    {formattedOriginal}
                  </span>
                </span>
              ) : (
                <span className="font-semibold text-lg text-white">
                  {formattedOriginal}
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default CourseCard;
