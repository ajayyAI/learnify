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
import { useRecentUsers } from '@/hooks/dashboard';
import type { RecentUser } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { AlertCircle, ArrowRight, Users } from 'lucide-react';
import Link from 'next/link';

export const RecentUsers = () => {
  const { data: recentUsers, isLoading, error } = useRecentUsers();

  if (error) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              Recent Users
            </CardTitle>
            <Button variant="ghost" size="icon" asChild>
              <Link href="/dashboard/users">
                <ArrowRight className="h-4 w-4" />
                <span className="sr-only">View all users</span>
              </Link>
            </Button>
          </div>
          <CardDescription>Failed to load recent users</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Recent Users
          </CardTitle>
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/users">
              <ArrowRight className="h-4 w-4" />
              <span className="sr-only">View all users</span>
            </Link>
          </Button>
        </div>
        <CardDescription>
          New users who recently joined the platform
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
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-2 w-2 rounded-full" />
                    </div>
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
              ))
            : recentUsers?.map((user: RecentUser) => (
                <div
                  key={user.id}
                  className="flex items-center gap-4 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={user.image || ''} alt={user.name} />
                    <AvatarFallback className="text-xs">
                      {user.name.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium leading-none">{user.name}</p>
                      {user.emailVerified && (
                        <div className="h-2 w-2 rounded-full bg-green-500" />
                      )}
                    </div>
                    <p className="text-muted-foreground text-sm">
                      {user.email}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      Joined{' '}
                      {formatDistanceToNow(new Date(user.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge
                      variant={
                        user.role === 'INSTRUCTOR'
                          ? 'default'
                          : user.role === 'STUDENT'
                            ? 'secondary'
                            : 'outline'
                      }
                      className="text-xs"
                    >
                      {user.role}
                    </Badge>
                    <div className="flex gap-2 text-muted-foreground text-xs">
                      <span>{user.enrollmentCount} enrollments</span>
                      {user.coursesCreated > 0 && (
                        <span>{user.coursesCreated} courses</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
          {!isLoading && (!recentUsers || recentUsers.length === 0) && (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Users className="mb-2 h-8 w-8 text-muted-foreground" />
              <p className="text-muted-foreground text-sm">
                No recent users found
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
