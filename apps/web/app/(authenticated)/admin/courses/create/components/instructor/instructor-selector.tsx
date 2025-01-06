'use client';

import { searchUsers } from '@/app/actions/users/search-users';
import { updateInstructorProfile } from '@/app/actions/users/update-instructor-profile';
import { useDebounce } from '@/hooks/use-debounce';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from '@learnify/design-system/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@learnify/design-system/components/ui/popover';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { cn } from '@learnify/design-system/lib/utils';
import { type TUser, UserRole } from '@learnify/types';
import { Search, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { InstructorFormValues } from './instructor-form';
import { InstructorModal } from './instructor-modal';

interface InstructorSelectorProps {
  value?: string;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
}

export function InstructorSelector({
  value,
  onChange,
  className,
  disabled = false,
}: InstructorSelectorProps) {
  const [open, setOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<TUser | null>(null);
  const [users, setUsers] = useState<TUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(searchQuery, 300);

  useEffect(() => {
    async function performSearch() {
      if (!debouncedSearch || debouncedSearch.length < 2) {
        setUsers([]);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const { success, data, error } = await searchUsers({
          query: debouncedSearch,
        });

        if (success && data?.items) {
          setUsers(data.items);
        } else {
          setError(error?.message || 'Failed to search users');
          setUsers([]);
        }
      } catch (_error) {
        setError('An unexpected error occurred');
        setUsers([]);
      } finally {
        setLoading(false);
      }
    }

    performSearch();
  }, [debouncedSearch]);

  const handleUserSelect = (user: TUser) => {
    setSelectedUser(user);

    if (user.role !== UserRole.INSTRUCTOR) {
      setModalOpen(true);
    } else {
      onChange(user.id);
      setOpen(false);
    }
  };

  const handleProfileSubmit = async (data: InstructorFormValues) => {
    if (!selectedUser) return;

    try {
      setLoading(true);
      const {
        success,
        data: updatedData,
        error,
      } = await updateInstructorProfile({
        userId: selectedUser.id,
        fullName: data.fullName,
        headline: data.headline,
        biography: data.biography,
        yearsOfExperience: data.yearsOfExperience,
        qualification: data.qualification,
      });

      if (success && updatedData?.user) {
        onChange(updatedData.user.id);
        setModalOpen(false);
        setOpen(false);
      } else {
        setError(error?.message || 'Failed to update instructor profile');
      }
    } catch (_error) {
      setError('An unexpected error occurred while updating profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn('w-full', className)}>
      <Popover
        open={open && !disabled}
        onOpenChange={(isOpen) => !disabled && setOpen(isOpen)}
      >
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            aria-expanded={open}
            aria-label="Select instructor"
            className="w-full justify-between"
            disabled={disabled}
          >
            {selectedUser ? (
              <div className="flex items-center gap-2 overflow-hidden">
                <Avatar className="h-6 w-6 shrink-0">
                  <AvatarImage
                    src={selectedUser.image ?? undefined}
                    alt={selectedUser.name || ''}
                  />
                  <AvatarFallback>
                    <User className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <span className="truncate">{selectedUser.name}</span>
                {selectedUser.role === UserRole.INSTRUCTOR && (
                  <Badge variant="secondary" className="shrink-0">
                    Instructor
                  </Badge>
                )}
              </div>
            ) : (
              <span className="text-muted-foreground">
                Select an instructor...
              </span>
            )}
            <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="max-h-[400px] w-[500px] overflow-y-auto p-0"
          align="start"
        >
          <Command className="w-full" shouldFilter={false}>
            <CommandInput
              placeholder="Search users..."
              value={searchQuery}
              onValueChange={setSearchQuery}
              className="h-12"
              disabled={loading}
            />

            {error && <p className="p-4 text-destructive text-sm">{error}</p>}

            <CommandEmpty className="p-4">
              {loading ? (
                <div className="space-y-3">
                  {[...new Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : searchQuery.length < 2 ? (
                'Type here to search...'
              ) : (
                'No users found.'
              )}
            </CommandEmpty>

            {users.length > 0 && (
              <CommandGroup className="p-2">
                {users.map((user) => (
                  <CommandItem
                    key={user.id}
                    onSelect={() => handleUserSelect(user)}
                    className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-accent"
                  >
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarImage
                        src={user.image ?? undefined}
                        alt={user.name || ''}
                      />
                      <AvatarFallback>
                        <User className="h-6 w-6" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{user.name}</span>
                      <span className="truncate text-muted-foreground text-sm">
                        {user.email}
                      </span>
                    </div>
                    {user.role === UserRole.INSTRUCTOR && (
                      <Badge variant="secondary" className="shrink-0">
                        Instructor
                      </Badge>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </Command>
        </PopoverContent>
      </Popover>

      <InstructorModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleProfileSubmit}
        selectedUser={selectedUser || undefined}
        loading={loading}
      />
    </div>
  );
}
