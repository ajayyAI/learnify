'use client';

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import type { Control } from 'react-hook-form';
import { InstructorSelector } from '../instructor/instructor-selector';
import type { CourseFormValues } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@learnify/design-system/components/ui/card';
import { useEffect, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@learnify/design-system/components/ui/avatar';
import { User, Pencil } from 'lucide-react';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { Alert, AlertDescription } from '@learnify/design-system/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { useInstructorPersistence } from '@/hooks/use-instructor-persistence';
import { getUserProfile } from '@/app/actions/users/get-instructor-profile';
import { Button } from '@learnify/design-system/components/ui/button';
import { InstructorModal } from '../instructor/instructor-modal';
import { updateInstructorProfile } from '@/app/actions/users/update-instructor-profile';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { InstructorFormValues } from '../instructor/schemas';

interface InstructorProps {
  control: Control<CourseFormValues>;
}

export function Instructor({ control }: InstructorProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const { instructorData, setInstructorData } = useInstructorPersistence('course-form-draft');

  const loadInstructorProfile = async (instructorId: string) => {
    if (!instructorId) {
      setInstructorData(null);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error } = await getUserProfile(instructorId);
      if (data) {
        setInstructorData({
          id: data.id,
          name: data.name,
          email: data.email,
          image: data.image,
          fullName: data.instructorProfile?.fullName || data.name,
          headline: data.instructorProfile?.headline || '',
          biography: data.instructorProfile?.biography || '',
          qualification: data.instructorProfile?.qualification || '',
          yearsOfExperience: data.instructorProfile?.yearsOfExperience || 0,
        });
      } else {
        setError(error?.message || 'Failed to load instructor profile');
      }
    } catch (err) {
      setError('An unexpected error occurred while loading instructor profile');
      console.error('Error loading instructor:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  useEffect(() => {
    const subscription = control._formValues.instructorId;
    if (subscription && !instructorData) {
      loadInstructorProfile(subscription);
    }
    return () => {};
  }, [control._formValues.instructorId, instructorData]);

  const handleProfileSubmit = async (data: InstructorFormValues) => {
    if (!instructorData) return;

    try {
      setIsLoading(true);
      const response = await updateInstructorProfile({
        ...data,
        userId: instructorData.id,
      });
      if (response.success) {
        setInstructorData({
          ...instructorData,
          ...data,
        });
        toast.success('Instructor profile updated successfully');
        setIsEditModalOpen(false);
      } else {
        toast.error(response.error?.message || 'Failed to update profile');
      }
    } catch (err) {
      toast.error('An unexpected error occurred');
      console.error('Error updating profile:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <FormField
        control={control}
        name="instructorId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Select an Instructor</FormLabel>
            <FormControl>
              <InstructorSelector 
                value={field.value} 
                onChange={(newValue) => {
                  field.onChange(newValue);
                  loadInstructorProfile(newValue);
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-4">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[200px]" />
                <Skeleton className="h-4 w-[150px]" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </CardContent>
        </Card>
      ) : instructorData ? (
        <Card>
          <CardHeader>
            <div className="flex items-center space-x-4">
              <Avatar className="h-12 w-12">
                <AvatarImage src={instructorData.image} alt={instructorData.name} />
                <AvatarFallback>
                  <User className="h-6 w-6" />
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle>{instructorData.name}</CardTitle>
                <CardDescription>{instructorData.email}</CardDescription>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <Badge variant="secondary">
                  Instructor
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsEditModalOpen(true)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {instructorData.headline && (
              <p className="font-medium">{instructorData.headline}</p>
            )}
            {instructorData.biography && (
              <p className="text-muted-foreground">{instructorData.biography}</p>
            )}
            <div className='flex flex-wrap gap-4 text-muted-foreground text-sm'>
              {instructorData.qualification && (
                <div>
                  <span className="font-medium">Qualification:</span>{' '}
                  {instructorData.qualification}
                </div>
              )}
              {instructorData.yearsOfExperience > 0 && (
                <div>
                  <span className="font-medium">Experience:</span>{' '}
                  {instructorData.yearsOfExperience} years
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <InstructorModal 
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleProfileSubmit}
        defaultValues={{
          fullName: instructorData?.fullName || '',
          headline: instructorData?.headline || '',
          biography: instructorData?.biography || '',
          qualification: instructorData?.qualification || '',
          yearsOfExperience: instructorData?.yearsOfExperience || 0,
        }}
        loading={isLoading}
        userId={instructorData?.id}
      />
    </div>
  );
}
