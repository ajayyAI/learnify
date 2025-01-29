'use client';

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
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
import { ScrollArea } from '@learnify/design-system/components/ui/scroll-area';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { cn } from '@learnify/design-system/lib/utils';
import type { InstructorSearchResult } from '@learnify/types';
import { Check, ChevronsUpDown, Search, User } from 'lucide-react';
import { useState } from 'react';
import { useInstructorSearch } from '../hooks/use-instructor-search';

interface InstructorSelectorProps {
  value?: string;
  onChange?: (value: string) => void;
  error?: string;
  disabled?: boolean;
  selectedInstructor?: InstructorSearchResult;
}

export function InstructorSelector({
  value,
  onChange,
  error,
  disabled,
  selectedInstructor,
}: InstructorSelectorProps) {
  const [open, setOpen] = useState(false);
  const {
    instructors,
    loading,
    error: searchError,
    setSearchQuery,
  } = useInstructorSearch();
  const [inputValue, setInputValue] = useState('');

  const handleSelect = (currentValue: string) => {
    onChange?.(currentValue);
    setOpen(false);
    setInputValue('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          // biome-ignore lint/a11y/useSemanticElements: <explanation>
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          className={cn(
            'w-full justify-between border-2 transition-colors',
            error
              ? 'border-destructive'
              : open
                ? 'border-primary'
                : 'border-input',
            'h-auto px-4 py-3 hover:bg-accent/5'
          )}
          disabled={disabled}
        >
          {selectedInstructor ? (
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8 ring-2 ring-primary/10">
                <AvatarImage
                  src={selectedInstructor.image || undefined}
                  alt={selectedInstructor.name || ''}
                />
                <AvatarFallback className="bg-primary/5">
                  <User className="h-4 w-4 text-primary" />
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col items-start gap-0.5">
                <span className="font-medium text-sm">
                  {selectedInstructor.name || selectedInstructor.email}
                </span>
                {selectedInstructor.name && selectedInstructor.email && (
                  <span className="text-muted-foreground text-xs">
                    {selectedInstructor.email}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
              <User className="h-4 w-4" />
              <span>Select instructor</span>
            </div>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] p-0"
        align="start"
      >
        <Command shouldFilter={false}>
          <div className="flex items-center border-b px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <CommandInput
              placeholder="Search by name or email..."
              value={inputValue}
              onValueChange={(value) => {
                setInputValue(value);
                setSearchQuery(value);
              }}
              className="h-11 border-0 focus:ring-0"
            />
          </div>
          <ScrollArea className="max-h-[300px]">
            <CommandList>
              {loading ? (
                <div className="space-y-2 p-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 px-2 py-3">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  <CommandEmpty className="py-6 text-center text-sm">
                    {searchError ||
                      (inputValue
                        ? 'No instructors found'
                        : 'Type to search instructors')}
                  </CommandEmpty>
                  <CommandGroup>
                    {instructors.map((instructor) => (
                      <CommandItem
                        key={instructor.id}
                        value={instructor.id}
                        onSelect={handleSelect}
                        className="px-4 py-3"
                      >
                        <div className="flex flex-1 items-center gap-3">
                          <Avatar className="h-10 w-10 ring-2 ring-primary/10">
                            <AvatarImage
                              src={instructor.image || undefined}
                              alt={instructor.name || ''}
                            />
                            <AvatarFallback className="bg-primary/5">
                              <User className="h-5 w-5 text-primary" />
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-medium text-sm">
                              {instructor.name || instructor.email}
                            </span>
                            {instructor.name && instructor.email && (
                              <span className="text-muted-foreground text-xs">
                                {instructor.email}
                              </span>
                            )}
                          </div>
                        </div>
                        <Check
                          className={cn(
                            'ml-auto h-4 w-4',
                            value === instructor.id
                              ? 'text-primary opacity-100'
                              : 'opacity-0'
                          )}
                        />
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </ScrollArea>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
