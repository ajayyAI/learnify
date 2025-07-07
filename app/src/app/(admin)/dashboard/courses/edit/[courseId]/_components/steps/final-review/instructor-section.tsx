'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAdminCourse } from '@/hooks/course-form/use-admin-course';
import { AlertTriangle, CheckCircle, Edit, Users, XCircle } from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const InstructorSection: React.FC = () => {
  const { courseId, navigateToStep } = useCourseForm();

  // Fetch the actual course data to get instructors
  const { data: course, isLoading } = useAdminCourse(courseId);

  const handleEditSection = () => {
    navigateToStep('instructor-details');
  };

  const instructorList = course?.instructors || [];

  // Validation summary
  const invalidList = instructorList.filter(({ instructor }) => {
    const { headline, bio, image } = instructor;
    return !headline || !bio || !image;
  });

  const allValid = invalidList.length === 0;
  const noInstructors = instructorList.length === 0;
  const acceptedInstructors = instructorList.filter(
    (entry) => entry.status === 'ACCEPTED'
  );

  if (isLoading) {
    return (
      <FormSection
        title="Instructors"
        description="Loading instructor information..."
        icon={<Users size={20} />}
        className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      >
        <div className="space-y-4">
          {[...new Array(2)].map((_, i) => (
            <div
              key={i}
              className="h-16 w-full animate-pulse rounded-xl bg-muted/50"
            />
          ))}
        </div>
      </FormSection>
    );
  }

  return (
    <FormSection
      title="Instructors"
      description="Review course instructors and their status"
      icon={<Users size={20} />}
      className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleEditSection}
          className="rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
        >
          <Edit size={14} className="mr-1" />
          Edit
        </Button>
      }
    >
      {/* Validation Summary */}
      <div className="mb-6 flex items-center justify-between rounded-xl border-2 bg-background/30 p-4 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-6 w-6 items-center justify-center">
            {noInstructors ? (
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            ) : allValid ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            )}
          </div>
          <div>
            <p className="font-medium text-foreground text-sm">
              {noInstructors
                ? 'No instructors assigned'
                : allValid
                  ? 'All instructors valid'
                  : 'Some instructors need profile updates'}
            </p>
            <p className="text-muted-foreground text-xs">
              {noInstructors
                ? 'Add at least one instructor to publish'
                : `${acceptedInstructors.length} instructor${acceptedInstructors.length !== 1 ? 's' : ''} ready`}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-medium text-foreground text-sm">
            {instructorList.length} Total
          </p>
          <p className="text-muted-foreground text-xs">
            {acceptedInstructors.length} Accepted
          </p>
        </div>
      </div>

      {/* Instructors List */}
      {instructorList.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed bg-background/30 p-8 text-center backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <AlertTriangle className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="font-medium text-foreground">
                No instructors assigned
              </p>
              <p className="text-muted-foreground text-sm">
                Add instructors to make your course credible
              </p>
            </div>
            <Button
              type="button"
              onClick={handleEditSection}
              variant="outline"
              className="rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
            >
              <Users size={14} className="mr-1" />
              Add Instructors
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation> */}
          {instructorList.map((entry) => {
            const {
              name = '',
              image,
              headline = '',
              bio = '',
            } = entry.instructor;
            const { status } = entry;

            const missingFields: string[] = [];
            if (!headline) missingFields.push('headline');
            if (!bio) missingFields.push('bio');
            if (!image) missingFields.push('image');

            return (
              <div
                key={entry.instructorId}
                className="flex items-center justify-between rounded-xl border-2 bg-background/30 p-4 backdrop-blur-sm"
              >
                <div className="flex items-center gap-4">
                  <Avatar className="h-12 w-12">
                    {image && <AvatarImage src={image} alt={name} />}
                    <AvatarFallback className="bg-primary/10">
                      {name
                        .split(' ')
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground">{name}</p>
                      {status === 'ACCEPTED' && (
                        <Badge
                          variant="outline"
                          className="border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950/30 dark:text-green-400"
                        >
                          <CheckCircle className="mr-1 h-3 w-3" />
                          Accepted
                        </Badge>
                      )}
                      {status === 'INVITED' && (
                        <Badge
                          variant="outline"
                          className="border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-400"
                        >
                          Invited
                        </Badge>
                      )}
                      {status === 'DECLINED' && (
                        <Badge
                          variant="outline"
                          className="border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400"
                        >
                          <XCircle className="mr-1 h-3 w-3" />
                          Declined
                        </Badge>
                      )}
                    </div>
                    {headline && (
                      <p className="text-muted-foreground text-sm">
                        {headline}
                      </p>
                    )}
                    {missingFields.length > 0 && (
                      <p className="text-amber-600 text-xs">
                        Missing: {missingFields.join(', ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {missingFields.length > 0 ? (
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                  ) : (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </FormSection>
  );
};

export default InstructorSection;
