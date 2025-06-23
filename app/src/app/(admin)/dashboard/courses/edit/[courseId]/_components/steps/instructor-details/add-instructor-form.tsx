'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { useAddInstructorToCourse } from '@/hooks/instructors';
import { useDebounce } from '@/hooks/use-debounce';
import { useUserSearch } from '@/hooks/user-search';
import { Loader2, Search, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AddInstructorFormProps, InstructorUser } from './types';

export function AddInstructorForm({
  courseId,
  existingIds,
}: AddInstructorFormProps) {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, 300);
  const { data: users = [], isFetching } = useUserSearch(debounced);

  const selectable = useMemo(
    () => users.filter((u) => !existingIds.includes(u.id)),
    [users, existingIds]
  );

  const { addInstructor, isAdding } = useAddInstructorToCourse({
    courseId,
    onSuccess: () => setQuery(''),
  });

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute top-3 left-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search users by name or email…"
          className="rounded-xl border-2 bg-background/50 pl-10 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={isAdding}
          aria-label="Search users"
        />
      </div>

      {debounced.length >= 2 && !isAdding && (
        <div className="rounded-xl border-2 bg-background/95 backdrop-blur-sm">
          {isFetching && (
            <p className="p-4 text-center text-muted-foreground text-sm">
              <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
              Searching…
            </p>
          )}
          {!isFetching && selectable.length === 0 && (
            <p className="p-4 text-center text-muted-foreground text-sm">
              No matching users found
            </p>
          )}
          {!isFetching &&
            selectable.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setQuery('');
                  addInstructor(u as InstructorUser);
                }}
                disabled={isAdding}
                className="flex w-full items-center gap-3 p-4 text-left transition-all duration-200 first:rounded-t-xl last:rounded-b-xl hover:bg-muted/50"
              >
                <Avatar className="h-10 w-10">
                  {u.image && <AvatarImage src={u.image} alt={u.name} />}
                  <AvatarFallback className="bg-primary/10">
                    {u.name
                      .split(' ')
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-sm">{u.name}</p>
                  <p className="truncate text-muted-foreground text-xs">
                    {u.email}
                  </p>
                </div>
                <UserPlus className="ml-auto h-4 w-4 text-muted-foreground" />
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
