'use client';

import {
  Alert,
  AlertDescription,
} from '@learnify/design-system/components/ui/alert';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Badge } from '@learnify/design-system/components/ui/badge';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Pencil, User } from 'lucide-react';
import { AlertCircle } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import type { Control } from 'react-hook-form';
import { InstructorProfileModal } from '../instructor/components/instructor-profile-modal';
import { InstructorSelector } from '../instructor/components/instructor-selector';
import { useInstructorProfile } from '../instructor/hooks/use-instructor-profile';
import type { InstructorProfileFormData } from '../instructor/types';
import type { CourseFormValues } from '../types';

interface InstructorProps {
  control: Control<CourseFormValues>;
}

export function Instructor({ control }: InstructorProps) {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const instructorId = control._formValues.instructorId;

  const {
    instructor: instructorData,
    loading: isLoading,
    error,
    updateProfile,
  } = useInstructorProfile({ instructorId });

  const handleProfileSubmit = async (data: InstructorProfileFormData) => {
    try {
      await updateProfile(data);
      toast.success('Instructor profile updated', {
        description: 'Profile information has been successfully saved.',
      });
      setIsEditModalOpen(false);
    } catch (err) {
      toast.error('Failed to update instructor profile', {
        description:
          'Please try again or contact support if the issue persists.',
      });
      console.error('Error updating profile:', err);
      throw err; // Re-throw to be handled by the form
    }
  };

  const handleModalClose = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    setIsEditModalOpen(false);
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent form submission
    e.stopPropagation(); // Stop event bubbling
    setIsEditModalOpen(true);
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
                onChange={field.onChange}
                error={error}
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
                <AvatarImage
                  src={instructorData.image}
                  alt={instructorData.name}
                />
                <AvatarFallback>
                  <User className="h-6 w-6" />
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle>{instructorData.name}</CardTitle>
                <CardDescription>{instructorData.email}</CardDescription>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <Badge variant="secondary">Instructor</Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleEditClick}
                  type="button"
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {instructorData.instructorProfile?.headline && (
              <p className="font-medium">
                {instructorData.instructorProfile.headline}
              </p>
            )}
            {instructorData.instructorProfile?.biography && (
              <p className="text-muted-foreground">
                {instructorData.instructorProfile.biography}
              </p>
            )}
            <div className="flex flex-wrap gap-4 text-muted-foreground text-sm">
              {instructorData.instructorProfile?.qualification && (
                <div>
                  <span className="font-medium">Qualification:</span>{' '}
                  {instructorData.instructorProfile.qualification}
                </div>
              )}
              {(instructorData.instructorProfile?.yearsOfExperience ?? 0) >
                0 && (
                <div>
                  <span className="font-medium">Experience:</span>{' '}
                  {instructorData.instructorProfile?.yearsOfExperience} years
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {instructorData && (
        <InstructorProfileModal
          open={isEditModalOpen}
          onClose={handleModalClose}
          onSubmit={handleProfileSubmit}
          defaultValues={{
            fullName:
              instructorData.instructorProfile?.fullName || instructorData.name,
            headline: instructorData.instructorProfile?.headline || '',
            biography: instructorData.instructorProfile?.biography || '',
            qualification:
              instructorData.instructorProfile?.qualification || '',
            yearsOfExperience:
              instructorData.instructorProfile?.yearsOfExperience || 0,
          }}
          loading={isLoading}
          userId={instructorData.id}
        />
      )}
    </div>
  );
}
