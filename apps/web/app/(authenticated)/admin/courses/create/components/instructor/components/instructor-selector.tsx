'use client';

import { CaretSortIcon } from '@radix-ui/react-icons';
import {
  Alert,
  AlertDescription,
} from '@learnify/design-system/components/ui/alert';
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
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { User } from 'lucide-react';
import { AlertCircle } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { useInstructorProfile } from '../hooks/use-instructor-profile';
import { useInstructorSearch } from '../hooks/use-instructor-search';
import type {
  InstructorProfileFormData,
  InstructorSelectorProps,
} from '../types';
import { InstructorProfileModal } from './instructor-profile-modal';

export function InstructorSelector({
  value,
  onChange,
  disabled = false,
  error: propError,
}: InstructorSelectorProps) {
  const [open, setOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const {
    instructors,
    loading: searchLoading,
    error: searchError,
    setSearchQuery,
  } = useInstructorSearch();

  const {
    instructor,
    loading: profileLoading,
    error: profileError,
    updateProfile,
  } = useInstructorProfile({ instructorId: value });

  const handleSelect = (instructorId: string) => {
    onChange(instructorId);
    setOpen(false);
  };

  const handleProfileSubmit = async (data: InstructorProfileFormData) => {
    try {
      await updateProfile(data);
      setModalOpen(false);
    } catch (_error) {
      // Error handling is managed by the hook
    }
  };

  const error = propError || searchError || profileError;
  const loading = searchLoading || profileLoading;

  return (
    <div className="flex flex-col gap-4">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            aria-label="Select an instructor"
            aria-expanded={open}
            aria-controls="instructor-select"
            aria-haspopup="listbox"
            className="w-full justify-between"
            disabled={disabled}
          >
            {instructor ? (
              <div className="flex items-center gap-2">
                {instructor.image ? (
                  <Image
                    src={instructor.image}
                    alt={instructor.name}
                    className="h-6 w-6 rounded-full"
                    width={24}
                    height={24}
                  />
                ) : (
                  <User className="h-4 w-4" />
                )}
                <span>{instructor.name}</span>
                {instructor.instructorProfile?.headline && (
                  <span className="text-muted-foreground">
                    - {instructor.role}
                  </span>
                )}
              </div>
            ) : (
              'Select instructor...'
            )}
            <CaretSortIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="p-0" align="start">
          <Command key={instructors.length}>
            <CommandInput
              placeholder="Search instructor..."
              onValueChange={setSearchQuery}
            />
            <CommandList id="instructor-search-list">
              <CommandEmpty>No instructors found.</CommandEmpty>
              <CommandGroup>
                {loading ? (
                  <div className="p-2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="mt-2 h-8 w-full" />
                  </div>
                ) : (
                  <>
                    {instructors.map((instructor) => (
                      <CommandItem
                        key={instructor.id}
                        value={instructor.id}
                        onSelect={() => handleSelect(instructor.id)}
                      >
                        <div className="flex items-center gap-2">
                          {instructor.image ? (
                            <Image
                              src={instructor.image}
                              alt={instructor.name}
                              className="h-6 w-6 rounded-full"
                              width={24}
                              height={24}
                            />
                          ) : (
                            <User className="h-4 w-4" />
                          )}
                          <div>
                            <div>{instructor.name}</div>
                            {instructor.instructorProfile?.headline && (
                              <div className="text-muted-foreground text-sm">
                                {instructor.instructorProfile.headline}
                              </div>
                            )}
                          </div>
                        </div>
                      </CommandItem>
                    ))}
                  </>
                )}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {instructor && (
        <InstructorProfileModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onSubmit={handleProfileSubmit}
          defaultValues={{
            fullName: instructor.instructorProfile?.fullName || instructor.name,
            headline: instructor.instructorProfile?.headline || '',
            biography: instructor.instructorProfile?.biography || '',
            qualification: instructor.instructorProfile?.qualification || '',
            yearsOfExperience:
              instructor.instructorProfile?.yearsOfExperience || 0,
          }}
          loading={loading}
          userId={instructor.id}
        />
      )}
    </div>
  );
}
