'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useRecentEnrollments } from '@/hooks/dashboard';
import type { RecentEnrollment } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { AlertCircle, ArrowRight, BookOpen } from 'lucide-react';
import Link from 'next/link';

export const RecentEnrollments = () => {
  const { data: recentEnrollments, isLoading, error } = useRecentEnrollments();

  if (error) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Recent Enrollments
            </CardTitle>
            <Button variant="ghost" size="icon" asChild>
              <Link href="/dashboard/enrollments">
                <ArrowRight className="h-4 w-4" />
                <span className="sr-only">View all enrollments</span>
              </Link>
            </Button>
          </div>
          <CardDescription>Failed to load recent enrollments</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Recent Enrollments
          </CardTitle>
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/enrollments">
              <ArrowRight className="h-4 w-4" />
              <span className="sr-only">View all enrollments</span>
            </Link>
          </Button>
        </div>
        <CardDescription>
          Latest course enrollments from students
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 rounded-lg border p-3"
                >
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-40" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-3 w-12" />
                  </div>
                </div>
              ))
            : recentEnrollments?.map((enrollment: RecentEnrollment) => (
                <div
                  key={enrollment.id}
                  className="flex items-center gap-4 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage
                      src={enrollment.user.image || ''}
                      alt={enrollment.user.name}
                    />
                    <AvatarFallback className="text-xs">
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
                      </span>
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {formatDistanceToNow(new Date(enrollment.enrolledAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge
                      variant={
                        enrollment.status === 'ACTIVE' ? 'default' : 'secondary'
                      }
                      className="text-xs"
                    >
                      {enrollment.status}
                    </Badge>
                    {enrollment.payment && (
                      <span className="text-muted-foreground text-xs">
                        ₹{enrollment.payment.amount.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
          {!isLoading &&
            (!recentEnrollments || recentEnrollments.length === 0) && (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <BookOpen className="mb-2 h-8 w-8 text-muted-foreground" />
                <p className="text-muted-foreground text-sm">
                  No recent enrollments found
                </p>
              </div>
            )}
        </div>
      </CardContent>
    </Card>
  );
};
