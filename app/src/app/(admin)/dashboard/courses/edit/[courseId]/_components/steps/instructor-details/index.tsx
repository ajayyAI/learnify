'use client';

import { useCourseForm } from '@/app/(admin)/dashboard/courses/edit/[courseId]/_components/shared/course-edit/form-context';
import FormSection from '@/app/(admin)/dashboard/courses/edit/[courseId]/_components/shared/form-section';
import { toast } from '@/components/ui/sonner';
import { useAdminCourse } from '@/hooks/course-form';
import type { User } from '@/types';

import { useCallback } from 'react';
import { useFieldArray } from 'react-hook-form';
import { REQUIRED_FIELDS } from './constants';
import { InstructorList } from './instructor-list';
import type { CourseInstructor } from './types';
import { UserSearch } from './user-search';
import { ValidationStatus } from './validation-status';

export function InstructorStep() {
  const { form, courseId } = useCourseForm();
  const { data: courseData } = useAdminCourse(courseId);
  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: 'instructor.instructors',
  });

  const isPublished = courseData?.status === 'PUBLISHED';
  const hasEnrollments = (courseData?.statistics?.enrollmentCount || 0) > 0;

  const invalidInstructors = fields.filter((field) =>
    REQUIRED_FIELDS.some((reqField) => {
      if (reqField === 'image') return !field.instructor.image;
      return !field.instructor[reqField];
    })
  );

  const existingInstructorIds = fields.map((field) => field.instructorId);

  const handleAddInstructor = useCallback(
    (user: User) => {
      if (existingInstructorIds.includes(user.id)) {
        toast.info('This user is already an instructor on this course.');
        return;
      }

      append({
        instructorId: user.id,
        status: 'INVITED',
        role: 'CO_INSTRUCTOR',
        isFeatured: false,
        canEdit: false,
        canManageQA: false,
        displayOrder: fields.length,
        instructor: {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          bio: user.bio,
          headline: user.headline,
          website: user.website,
          socialLinks: user.socialLinks as Record<string, string> | undefined,
        },
      });

      toast.success(`${user.name} has been added as an instructor.`);
    },
    [append, existingInstructorIds, fields.length]
  );

  const handleUpdateInstructor = useCallback(
    (index: number, updates: Partial<CourseInstructor>) => {
      update(index, { ...fields[index], ...updates });
    },
    [update, fields]
  );

  const handleRemoveInstructor = useCallback(
    (index: number) => {
      const instructor = fields[index];

      // Prevent removing the last instructor from published courses
      if (isPublished && fields.length === 1) {
        toast.error(
          'Cannot remove the last instructor from a published course. Unpublish the course first to make changes.',
          { duration: 5000 }
        );
        return;
      }

      remove(index);
      toast.success(`${instructor.instructor.name} has been removed.`);
    },
    [remove, fields, isPublished]
  );

  return (
    <FormSection
      title="Course Instructors"
      description="Manage instructors for this course. Configure roles, permissions, and display settings."
    >
      <div className="space-y-6">
        {/* Validation Status */}
        <ValidationStatus
          instructorCount={fields.length}
          invalidCount={invalidInstructors.length}
        />

        {/* Main Content */}
        <div className="space-y-4">
          {/* Header with Add Search */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-semibold text-lg">Course Instructors</h3>
              <p className="text-muted-foreground text-sm">
                {fields.length} instructor{fields.length !== 1 ? 's' : ''}{' '}
                configured
              </p>
            </div>
            <div className="w-full sm:w-80">
              <UserSearch
                onSelectUser={handleAddInstructor}
                existingIds={existingInstructorIds}
              />
            </div>
          </div>

          {/* Instructor List */}
          <InstructorList
            instructors={fields as CourseInstructor[]}
            onRemoveInstructor={handleRemoveInstructor}
            onUpdateInstructor={handleUpdateInstructor}
            isPublished={isPublished}
            hasEnrollments={hasEnrollments}
          />
        </div>
      </div>
    </FormSection>
  );
}
