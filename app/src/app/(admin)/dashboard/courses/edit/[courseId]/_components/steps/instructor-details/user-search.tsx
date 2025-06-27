'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/sonner';
import { useDebounce } from '@/hooks/use-debounce';
import { searchUsers } from '@/services/user-service';
import type { User } from '@/types';
import { Loader2, Search, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SEARCH_DEBOUNCE_MS, SEARCH_MIN_LENGTH } from './constants';
import type { UserSearchProps } from './types';

export function UserSearch({ onSelectUser, existingIds }: UserSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const debouncedQuery = useDebounce(query, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    if (debouncedQuery.length < SEARCH_MIN_LENGTH) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    const fetchUsers = async () => {
      setIsLoading(true);
      try {
        const users = await searchUsers(debouncedQuery);
        const filtered = users.filter((u) => !existingIds.includes(u.id));
        setResults(filtered);
        setIsOpen(true);
      } catch (error) {
        toast.error('Failed to search for users.');
        setIsOpen(false);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsers();
  }, [debouncedQuery, existingIds]);

  const handleSelectUser = (user: User) => {
    onSelectUser(user);
    setQuery('');
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search to add instructors..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={isLoading}
          className="border-input bg-background pl-10 focus-visible:border-ring focus-visible:ring-0 focus-visible:ring-offset-0"
        />
        {isLoading && (
          <Loader2 className="-translate-y-1/2 absolute top-1/2 right-3 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* Search Results Dropdown */}
      {isOpen && (
        <div className="absolute top-full right-0 left-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-md border bg-background shadow-lg">
          {results.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground text-sm">
              No users found matching your search
            </div>
          ) : (
            <div className="p-1">
              {results.map((user) => (
                <button
                  key={user.id}
                  onClick={() => handleSelectUser(user)}
                  className="flex w-full items-center gap-3 rounded-sm p-3 text-left hover:bg-muted/50 focus:bg-muted/50 focus:outline-none"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.image || ''} alt={user.name} />
                    <AvatarFallback className="bg-muted text-xs">
                      {user.name[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-sm">{user.name}</p>
                    <p className="truncate text-muted-foreground text-xs">
                      {user.email}
                    </p>
                  </div>
                  <UserPlus className="h-4 w-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
