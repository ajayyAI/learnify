'use client';

import { useCourseById } from '@/hooks/course';
import { useRemoveInstructorFromCourse } from '@/hooks/instructors';
import { AlertTriangle, CheckCircle, Lightbulb, Users } from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';
import { AddInstructorForm } from './add-instructor-form';
import { CurrentInstructorList } from './instructor-list';
import type { CourseInstructorEntry } from './types';

const InstructorStep: React.FC = () => {
  const { courseId } = useCourseForm();

  // Fetch the actual course data to get instructors
  const { data: course, isLoading } = useCourseById({
    courseId,
    options: { includeRelations: true },
  });

  const { removeInstructor, isRemoving } = useRemoveInstructorFromCourse({
    courseId,
  });

  // Get instructors from the actual course data (not form data)
  const instructorList: CourseInstructorEntry[] = course?.instructors || [];

  // Validation summary
  const invalidList = instructorList.filter(({ instructor }) => {
    const { headline, bio, image } = instructor;
    return !headline || !bio || !image;
  });

  const allValid = invalidList.length === 0;
  const noInstructors = instructorList.length === 0;

  if (isLoading) {
    return (
      <div className="space-y-8">
        <FormSection
          title="Instructors"
          description="Loading instructor information..."
          icon={<Users size={20} />}
          className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
        >
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="h-16 w-full animate-pulse rounded-xl bg-muted/50"
              />
            ))}
          </div>
        </FormSection>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <FormSection
        title="Course Instructors"
        description="Add additional instructors to collaborate on this course. Instructors need complete profiles (name, bio, headline, and image) for the course to be published."
        icon={<Users size={20} />}
        className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      >
        <div className="space-y-6">
          {/* Validation Summary */}
          <div className="rounded-xl border-2 bg-muted/20 p-4 backdrop-blur-sm">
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
                    ? 'Validation Issues'
                    : allValid
                      ? 'Validation Passed'
                      : 'Validation Issues'}
                </p>
                <p className="text-muted-foreground text-xs">
                  {noInstructors
                    ? 'You need at least one instructor to publish this course.'
                    : allValid
                      ? 'All instructors have complete profiles.'
                      : `${invalidList.length} instructor${invalidList.length > 1 ? 's' : ''} missing profile fields.`}
                </p>
              </div>
            </div>
          </div>

          {/* Current Instructors */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">
              Current Instructors ({instructorList.length})
            </h3>
            <CurrentInstructorList
              instructorList={instructorList}
              isRemoving={isRemoving}
              removeInstructor={removeInstructor}
            />
          </div>

          {/* Add New Instructor */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">Add Instructor</h3>
            <AddInstructorForm
              courseId={courseId}
              existingIds={instructorList.map((inst) => inst.instructor.id)}
            />
          </div>

          {/* Pro Tip */}
          <div className="rounded-xl border-2 bg-accent/10 p-4 backdrop-blur-sm">
            <div className="flex items-start space-x-3">
              <Lightbulb size={16} className="mt-0.5 text-yellow-500" />
              <div>
                <h4 className="mb-2 font-medium text-sm text-yellow-600">
                  Pro Tip
                </h4>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Instructors with complete profiles (bio, headline, and profile
                  image) help build trust with students and increase course
                  enrollment rates. Make sure all instructors have updated their
                  profiles before publishing.
                </p>
              </div>
            </div>
          </div>
        </div>
      </FormSection>
    </div>
  );
};

export default InstructorStep;
