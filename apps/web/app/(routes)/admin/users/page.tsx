'use client';

import { getUsers, updateUser } from '@/app/(server)/actions/users';
import { Pagination } from '@/components/pagination';
import { useDebounce } from '@/hooks/use-debounce';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@learnify/design-system/components/ui/dialog';
import { Input } from '@learnify/design-system/components/ui/input';
import { Label } from '@learnify/design-system/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learnify/design-system/components/ui/select';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { User, UserRole } from '@learnify/types';
import { Loader2, Pencil, Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import type * as React from 'react';

export default function UsersPage() {
  const searchParams = useSearchParams();
  const page = Number(searchParams.get('page')) || 1;
  const limit = 10;

  const [users, setUsers] = useState<User[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | 'ALL'>('ALL');
  const [debouncedSearch] = useDebounce(searchQuery, 300);
  const [isPending, startTransition] = useTransition();

  const getRoleFilter = useCallback(
    (role: UserRole | 'ALL'): UserRole | undefined => {
      return role === 'ALL' ? undefined : role;
    },
    []
  );

  const fetchUsers = useCallback(
    async (params: { search?: string; role?: UserRole } = {}) => {
      try {
        const response = await getUsers({
          page,
          limit,
          ...params,
          role: getRoleFilter(selectedRole),
        });
        if (response.success && response.data) {
          setUsers(response.data.items);
          if (response.meta.pagination) {
            setTotalPages(response.meta.pagination.totalPages);
          }
        } else {
          throw new Error('Failed to fetch users');
        }
      } catch (_error) {
        toast('Failed to fetch users');
      } finally {
        setIsLoading(false);
      }
    },
    [page, getRoleFilter, selectedRole]
  );

  useEffect(() => {
    startTransition(() => {
      fetchUsers({
        search: debouncedSearch,
        role: getRoleFilter(selectedRole),
      });
    });
  }, [fetchUsers, debouncedSearch, selectedRole, getRoleFilter]);

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    try {
      const formData = new FormData(e.target as HTMLFormElement);
      const role = formData.get('role') as UserRole;
      const name = formData.get('name') as string;

      if (selectedUser.role === role) {
        toast('Role not changed');
        return;
      }

      // Optimistic update
      setUsers((prev) =>
        prev.map((user) =>
          user.id === selectedUser.id ? { ...user, role, name } : user
        )
      );

      const response = await updateUser(selectedUser.id, { role });

      if (response.success) {
        toast('User updated successfully');
      } else {
        throw new Error(response.error?.message || 'Update failed');
      }

      setIsDialogOpen(false);
      fetchUsers();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Update failed');
      fetchUsers();
    }
  };

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-red-100 text-red-800';
      case 'INSTRUCTOR':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-2xl">Users</h1>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute top-2.5 left-2.5 h-4 w-4 text-gray-500" />
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select
            value={selectedRole}
            onValueChange={(value) =>
              setSelectedRole(value as UserRole | 'ALL')
            }
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Roles</SelectItem>
              <SelectItem value="ADMIN">Admin</SelectItem>
              <SelectItem value="INSTRUCTOR">Instructor</SelectItem>
              <SelectItem value="USER">User</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading || isPending ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-8">
            <p className="text-gray-500">No users found</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between rounded-lg border bg-card p-4 transition-colors hover:bg-accent/5"
              >
                <div className="flex items-center space-x-4">
                  <Avatar>
                    <AvatarImage
                      src={user.image || undefined}
                      alt={user.name || ''}
                    />
                    <AvatarFallback>
                      {user.name
                        ?.split(' ')
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase() || user.email[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-medium">
                      {user.name || 'Unnamed User'}
                    </h3>
                    <p className="text-muted-foreground text-sm">
                      {user.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <Badge
                    variant="secondary"
                    className={getRoleBadgeColor(user.role)}
                  >
                    {user.role}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setSelectedUser(user);
                      setIsDialogOpen(true);
                    }}
                    aria-label={`Edit ${user.name || 'user'}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>Update the user details below</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateUser} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                disabled
                id="name"
                name="name"
                defaultValue={selectedUser?.name || ''}
                placeholder="Enter user name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Select name="role" defaultValue={selectedUser?.role}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="INSTRUCTOR">Instructor</SelectItem>
                  <SelectItem value="USER">User</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Update</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {!isLoading && users.length > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          hasNextPage={page < totalPages}
          hasPreviousPage={page > 1}
        />
      )}
    </div>
  );
}
