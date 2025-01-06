'use client';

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
import { searchUsers } from '@/app/actions/users/search-users';
import { CaretSortIcon } from '@radix-ui/react-icons';
import { useDebounce } from '@/hooks/use-debounce';
import { useEffect, useState } from 'react';
import { InstructorModal } from './instructor-modal';
import { Button } from '@learnify/design-system/components/ui/button';
import { updateInstructorProfile } from '@/app/actions/users/update-instructor-profile';
import { User } from 'lucide-react';
import { getUserProfile } from '@/app/actions/users/get-instructor-profile';
import { toast } from '@learnify/design-system/components/ui/sonner';
import Image from 'next/image';
import type { InstructorFormValues, InstructorOption } from './schemas';

interface InstructorSelectorProps {
  value?: string;
  onChange: (value: string) => void;
}

export function InstructorSelector({ value, onChange }: InstructorSelectorProps) {
  const [open, setOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<InstructorOption[]>([]);
  const [selectedInstructor, setSelectedInstructor] = useState<InstructorOption | null>(null);
  const debouncedSearch = useDebounce(searchQuery, 300);

  useEffect(() => {
    const searchInstructors = async () => {
      if (!debouncedSearch || debouncedSearch.trim().length === 0) {
        setOptions([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const response = await searchUsers({ query: debouncedSearch.trim() });
        if (response.success && response.data?.items) {
          setOptions(response.data.items);
        } else {
          toast.error(response.error?.message || 'Failed to search instructors');
        }
      } catch (error) {
        console.error('Error searching instructors:', error);
        toast.error('Failed to search instructors');
      } finally {
        setLoading(false);
      }
    };

    searchInstructors();
  }, [debouncedSearch]);

  // Load selected instructor details
  useEffect(() => {
    const loadSelectedInstructor = async () => {
      if (!value) {
        setSelectedInstructor(null);
        return;
      }

      try {
        setLoading(true);
        const response = await getUserProfile(value);
        if (response.success && response.data) {
          setSelectedInstructor(response.data);
        } else {
          toast.error(response.error?.message || 'Failed to load instructor profile');
        }
      } catch (error) {
        console.error('Error loading instructor:', error);
        toast.error('Failed to load instructor profile');
      } finally {
        setLoading(false);
      }
    };

    loadSelectedInstructor();
  }, [value]);

  const handleSelect = (instructorId: string) => {
    onChange(instructorId);
    setOpen(false);
  };

  const handleProfileSubmit = async (data: InstructorFormValues) => {
    if (!selectedInstructor) return;

    try {
      setLoading(true);
      const response = await updateInstructorProfile({
        ...data,
        userId: selectedInstructor.id,
      });
      if (response.success) {
        setSelectedInstructor({
          ...selectedInstructor,
          instructorProfile: {
            ...selectedInstructor.instructorProfile,
            ...data,
          },
        });
        toast.success('Instructor profile updated successfully');
        setModalOpen(false);
      } else {
        toast.error(response.error?.message || 'Failed to update profile');
      }
    } catch (err) {
      toast.error('An unexpected error occurred');
      console.error('Error updating profile:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            aria-expanded={open}
            className="w-full justify-between"
          >
            {selectedInstructor ? (
              <div className="flex items-center gap-2">
                {selectedInstructor.image ? (
                  <Image
                    src={selectedInstructor.image}
                    alt={selectedInstructor.name || ''}
                    className="h-6 w-6 rounded-full"
                    width={24}
                    height={24}
                  />
                ) : (
                  <User className="h-4 w-4" />
                )}
                <span>{selectedInstructor.name}</span>
                {selectedInstructor.instructorProfile?.headline && (
                  <span className="text-muted-foreground">
                    - {selectedInstructor.instructorProfile.headline}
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
          <Command>
            <CommandInput
              placeholder="Search instructor..."
              className="h-9"
              value={searchQuery}
              onValueChange={setSearchQuery}
            />
            <CommandList>
              <CommandEmpty>No instructors found.</CommandEmpty>
              <CommandGroup>
                {loading ? (
                  <div className="p-2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="mt-2 h-8 w-full" />
                  </div>
                ) : (
                  options.map((instructor) => (
                    <CommandItem
                      key={instructor.id}
                      value={instructor.id}
                      onSelect={() => handleSelect(instructor.id)}
                    >
                      <div className="flex items-center gap-2">
                        {instructor.image ? (
                          <Image
                            src={instructor.image}
                            alt={instructor.name || ''}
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
                  ))
                )}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <InstructorModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleProfileSubmit}
        defaultValues={{
          fullName:
            selectedInstructor?.instructorProfile?.fullName ||
            selectedInstructor?.name ||
            '',
          headline: selectedInstructor?.instructorProfile?.headline || '',
          biography: selectedInstructor?.instructorProfile?.biography || '',
          qualification: selectedInstructor?.instructorProfile?.qualification || '',
          yearsOfExperience: selectedInstructor?.instructorProfile?.yearsOfExperience || 0,
        }}
        loading={loading}
        userId={selectedInstructor?.id}
      />
    </div>
  );
}
