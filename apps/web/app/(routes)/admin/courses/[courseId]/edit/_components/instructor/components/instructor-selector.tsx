'use client';

import { CaretSortIcon, CheckIcon } from '@radix-ui/react-icons';
import {
  Avatar,
  AvatarFallback,
} from '@learnify/design-system/components/ui/avatar';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@learnify/design-system/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@learnify/design-system/components/ui/popover';
import { cn } from '@learnify/design-system/lib/utils';
import { Loader2, User } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { useInstructorSearch } from '../hooks/use-instructor-search';

interface InstructorSelectorProps {
  value?: string;
  onChange: (id: string) => void;
  disabled?: boolean;
  error?: string;
}

export function InstructorSelector({
  value,
  onChange,
  disabled = false,
  error,
}: InstructorSelectorProps) {
  const [open, setOpen] = useState(false);
  const {
    instructors,
    loading,
    error: searchError,
    setSearchQuery,
  } = useInstructorSearch();

  const selectedInstructor = instructors.find((i) => i.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          aria-expanded={open}
          aria-label="Select an instructor"
          className={cn(
            'w-full justify-between',
            error && 'border-destructive'
          )}
          disabled={disabled}
        >
          {selectedInstructor ? (
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                {selectedInstructor.image ? (
                  <Image
                    src={selectedInstructor.image}
                    alt={selectedInstructor.name || ''}
                    width={24}
                    height={24}
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <AvatarFallback>
                    <User className="h-4 w-4" />
                  </AvatarFallback>
                )}
              </Avatar>
              <div className="flex flex-col items-start">
                <span className="font-medium text-sm">
                  {selectedInstructor.name || selectedInstructor.email}
                </span>
                {selectedInstructor.courseInstructor?.[0]?.title && (
                  <span className="line-clamp-1 text-muted-foreground text-xs">
                    {selectedInstructor.courseInstructor[0].title}
                  </span>
                )}
              </div>
            </div>
          ) : (
            'Select instructor...'
          )}
          <CaretSortIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <Command>
          <CommandInput
            placeholder="Search instructor..."
            onValueChange={setSearchQuery}
            className="h-9"
          />
          <CommandList>
            <CommandEmpty>
              {loading ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              ) : searchError ? (
                <div className="py-6 text-center text-destructive text-sm">
                  {searchError}
                </div>
              ) : (
                <div className="py-6 text-center text-sm">
                  No instructors found
                </div>
              )}
            </CommandEmpty>
            <CommandGroup>
              {instructors.map((instructor) => (
                <CommandItem
                  key={instructor.id}
                  value={instructor.id}
                  onSelect={() => {
                    onChange(instructor.id);
                    setOpen(false);
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      {instructor.image ? (
                        <Image
                          src={instructor.image}
                          alt={instructor.name || ''}
                          width={24}
                          height={24}
                          className="h-full w-full rounded-full object-cover"
                        />
                      ) : (
                        <AvatarFallback>
                          <User className="h-4 w-4" />
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <div className="flex flex-col items-start">
                      <span className="font-medium text-sm">
                        {instructor.name || instructor.email}
                      </span>
                      {instructor.courseInstructor?.[0]?.title && (
                        <span className="line-clamp-1 text-muted-foreground text-xs">
                          {instructor.courseInstructor[0].title}
                        </span>
                      )}
                    </div>
                  </div>
                  {instructor.id === value && (
                    <CheckIcon className="ml-auto h-4 w-4 opacity-70" />
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
