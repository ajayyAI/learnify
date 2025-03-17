'use client';

import { DataTable } from '@/app/(admin)/_components/data-table';
import { userColumns } from '@/app/(admin)/_components/data-table/columns/user-columns';
import { useUsersTable } from '@/hooks/dashboard';
import { Button } from '@learnify/design-system/components/ui/button';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { UserPlus } from 'lucide-react';
import type { User } from '../../_components/data-table/types';

const UsersPage = () => {
  const { data: users, isLoading } = useUsersTable();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-3xl">Users</h1>
        <Button>
          <UserPlus className="mr-2 h-4 w-4" />
          Add User
        </Button>
      </div>

      <div className="rounded-md border">
        {isLoading ? (
          <div className="space-y-4 p-8">
            <Skeleton className="h-8 w-full max-w-sm" />
            <Skeleton className="h-96 w-full" />
          </div>
        ) : (
          <DataTable
            columns={userColumns}
            data={(users as User[]) || []}
            filterKey="email"
            filterPlaceholder="Filter by email..."
          />
        )}
      </div>
    </div>
  );
};

export default UsersPage;
