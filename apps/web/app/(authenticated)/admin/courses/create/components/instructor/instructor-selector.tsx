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
import { type TUser, UserRole } from '@learnify/types';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InstructorModal } from './instructor-modal';

interface InstructorSelectorProps {
  value?: string;
  onChange: (value: string) => void;
}

export function InstructorSelector({
  value,
  onChange,
}: InstructorSelectorProps) {
  const [open, setOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<TUser | null>(null);
  const [users, setUsers] = useState<TUser[]>([]);
  const [loading, setLoading] = useState(false);

  const debouncedSearch = useDebounce(searchQuery, 300);

  useEffect(() => {
    async function performSearch() {
      if (!debouncedSearch) {
        setUsers([]);
        return;
      }

      setLoading(true);
      try {
        const { success, data, error } = await searchUsers({
          query: debouncedSearch,
        });
        if (success && data?.users) {
          setUsers(data.users);
        } else {
          console.error('Failed to search users:', error?.message);
          setUsers([]);
        }
      } catch (error) {
        console.error('Error searching users:', error);
        setUsers([]);
      } finally {
        setLoading(false);
      }
    }

    performSearch();
  }, [debouncedSearch]);

  const handleUserSelect = (user: TUser) => {
    setSelectedUser(user);
    setOpen(false);

    if (user.role !== UserRole.INSTRUCTOR) {
      setModalOpen(true);
    } else {
      onChange(user.id);
    }
  };

  const handleProfileSubmit = async (data: {
    bio: string;
    expertise: string[];
    qualification: string;
    experience: number;
  }) => {
    if (!selectedUser) return;

    try {
      const {
        success,
        data: updatedData,
        error,
      } = await updateInstructorProfile({
        userId: selectedUser.id,
        ...data,
      });

      if (success && updatedData?.user) {
        onChange(updatedData.user.id);
        setModalOpen(false);
      } else {
        console.error('Failed to update instructor profile:', error?.message);
      }
    } catch (error) {
      console.error('Failed to update instructor profile:', error);
    }
  };

  return (
    <div className="w-full">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-between">
            {selectedUser ? (
              <div className="flex items-center gap-2">
                <Avatar className="h-6 w-6">
                  <AvatarImage src={selectedUser.image ?? undefined} />
                  <AvatarFallback>{selectedUser.name?.[0]}</AvatarFallback>
                </Avatar>
                <span>{selectedUser.name}</span>
                {selectedUser.role === UserRole.INSTRUCTOR && (
                  <Badge variant="secondary">Instructor</Badge>
                )}
              </div>
            ) : (
              'Select an instructor...'
            )}
            <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0">
          <Command>
            <CommandInput
              placeholder="Search users..."
              value={searchQuery}
              onValueChange={setSearchQuery}
            />
            <CommandEmpty>
              {loading ? (
                <div className="space-y-2 p-4">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ) : (
                'No users found.'
              )}
            </CommandEmpty>
            <CommandGroup>
              {users.map((user) => (
                <CommandItem
                  key={user.id}
                  onSelect={() => handleUserSelect(user)}
                  className="flex items-center gap-2"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.image ?? undefined} />
                    <AvatarFallback>{user.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <span className="font-medium">{user.name}</span>
                    <span className="text-muted-foreground text-sm">
                      {user.email}
                    </span>
                  </div>
                  {user.role === UserRole.INSTRUCTOR && (
                    <Badge variant="secondary" className="ml-auto">
                      Instructor
                    </Badge>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </PopoverContent>
      </Popover>

      <InstructorModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleProfileSubmit}
        selectedUser={selectedUser || undefined}
      />
    </div>
  );
}
