'use client';

import { useUsersTable } from '@/hooks/dashboard';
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
import { formatDistanceToNow } from 'date-fns';

export const RecentUsers = () => {
  const { data: users, isLoading, error } = useUsersTable();
  const recentUsers = users || [];

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Users</CardTitle>
          <CardDescription>Failed to load recent users</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Users</CardTitle>
        <CardDescription>
          New users who joined in the last 30 days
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
            : recentUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-4 rounded-md border p-4"
                >
                  <Avatar>
                    <AvatarImage src={user.image || ''} alt={user.name} />
                    <AvatarFallback>
                      {user.name.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 space-y-1">
                    <p className="font-medium leading-none">{user.name}</p>
                    <p className="text-muted-foreground text-sm">
                      {user.email}
                      <span className="ml-2 text-xs">
                        (Joined{' '}
                        {formatDistanceToNow(new Date(user.createdAt), {
                          addSuffix: true,
                        })}
                        )
                      </span>
                    </p>
                  </div>
                  <Badge
                    variant={
                      user.role === 'INSTRUCTOR'
                        ? 'default'
                        : user.role === 'STUDENT'
                          ? 'secondary'
                          : 'outline'
                    }
                    className="ml-auto"
                  >
                    {user.role}
                  </Badge>
                </div>
              ))}
        </div>
      </CardContent>
    </Card>
  );
};
