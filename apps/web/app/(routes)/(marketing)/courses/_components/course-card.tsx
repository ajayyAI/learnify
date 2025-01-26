import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import type { Course } from '@learnify/types';
import { Clock, GraduationCap, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

interface CourseCardProps {
  course: Course;
}

export function CourseCard({ course }: CourseCardProps) {
  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'INR',
  }).format(Number(course.price));

  const formattedDiscountedPrice = course.discountPrice
    ? new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'INR',
      }).format(Number(course.discountPrice))
    : null;

  return (
    <Card className="group overflow-hidden transition-all hover:shadow-lg">
      <div className="relative aspect-video overflow-hidden">
        <Image
          src={course.thumbnail?.url ?? '/placeholder-course.jpg'}
          alt={course.title}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Badge
            variant="secondary"
            className="bg-orange-100 text-orange-700 hover:bg-orange-200 dark:bg-orange-900/30 dark:text-orange-400"
          >
            {course.level.replace('_', ' ')}
          </Badge>
          {course.totalDuration && (
            <Badge variant="outline" className="gap-1">
              <Clock className="h-3 w-3" />
              {course.totalDuration} hours
            </Badge>
          )}
        </div>

        <div className="space-y-2">
          <Link href={`/courses/${course.slug}`} className="group/title">
            <h3 className="line-clamp-1 font-semibold text-lg tracking-tight group-hover/title:text-orange-600">
              {course.title}
            </h3>
          </Link>
          <p className="line-clamp-2 text-muted-foreground text-sm">
            {course.description}
          </p>
        </div>

        <div className="flex items-center justify-between text-muted-foreground text-sm">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4" />
            <span>{course.instructors[0]?.instructor.name}</span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4" />
            <span>{course.enrollmentCount}</span>
          </div>
        </div>

        <div className="flex items-center justify-between border-t pt-4">
          <div className="space-y-1">
            <span className="font-semibold text-lg text-orange-600">
              {formattedDiscountedPrice ?? formattedPrice}
            </span>
            {formattedDiscountedPrice && (
              <span className="block text-muted-foreground text-sm line-through">
                {formattedPrice}
              </span>
            )}
          </div>
          <Link href={`/courses/${course.slug}`}>
            <Button>View Course</Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
