'use client';

import { useRecentEnrollments } from '@/hooks/dashboard';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Badge } from '@learnify/design-system/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import type { Enrollment } from '@learnify/types';
import { formatDistanceToNow } from 'date-fns';

export const RecentEnrollments = () => {
  const { data, isLoading, error } = useRecentEnrollments();
  const recentEnrollments = data?.data || [];

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Enrollments</CardTitle>
          <CardDescription>Failed to load recent enrollments</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Enrollments</CardTitle>
        <CardDescription>
          Recent course enrollments in the last 30 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 rounded-md border p-4"
                >
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <Skeleton className="h-6 w-16" />
                </div>
              ))
            : recentEnrollments.map((enrollment: Enrollment) => {
                // Skip enrollments without user or course data
                if (!enrollment.user || !enrollment.course) {
                  return null;
                }

                return (
                  <div
                    key={enrollment.id}
                    className="flex items-center gap-4 rounded-md border p-4"
                  >
                    <Avatar>
                      <AvatarImage
                        src={enrollment.user.image || ''}
                        alt={enrollment.user.name}
                      />
                      <AvatarFallback>
                        {enrollment.user.name.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-1">
                      <p className="font-medium leading-none">
                        {enrollment.user.name}
                      </p>
                      <p className="text-muted-foreground text-sm">
                        enrolled in{' '}
                        <span className="font-medium text-foreground">
                          {enrollment.course.title}
                        </span>{' '}
                        {formatDistanceToNow(new Date(enrollment.enrolledAt), {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                    <Badge
                      variant={
                        enrollment.status === 'ACTIVE' ? 'default' : 'secondary'
                      }
                      className="ml-auto"
                    >
                      {enrollment.status}
                    </Badge>
                  </div>
                );
              })}
        </div>
      </CardContent>
    </Card>
  );
};
