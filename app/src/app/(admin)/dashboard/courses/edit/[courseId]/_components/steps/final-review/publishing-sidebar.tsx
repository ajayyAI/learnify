'use client';

import { Button } from '@/components/ui/button';
import { useCourseById } from '@/hooks/course';
import { toast } from '@/hooks/use-toast';
import { AlertCircle, Check, CheckCircle, Globe, Save, X } from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const PublishingSidebar: React.FC = () => {
  const { form, courseId } = useCourseForm();
  const formData = form.getValues();
  const errors = form.formState.errors;

  // Fetch instructor data for validation
  const { data: course } = useCourseById({
    courseId,
    options: { includeRelations: true },
  });

  const getTotalLessons = () => {
    return formData.curriculum.chapters.reduce(
      (total, chapter) => total + chapter.lessons.length,
      0
    );
  };

  // Instructor validation
  const instructorList = course?.instructors || [];
  const validInstructors = instructorList.filter(({ instructor }) => {
    const { headline, bio, image } = instructor;
    return headline && bio && image;
  });
  const hasValidInstructors =
    instructorList.length > 0 &&
    validInstructors.length === instructorList.length;

  // Check completion status
  const sections = [
    {
      title: 'Basic Information',
      completed:
        !errors.courseInfo &&
        formData.courseInfo.title &&
        formData.courseInfo.subtitle &&
        formData.courseInfo.description &&
        formData.courseInfo.category,
      description: 'Title, description, and category',
    },
    {
      title: 'Pricing',
      completed: !errors.pricing,
      description: 'Course price and promotions',
    },
    {
      title: 'Instructors',
      completed: hasValidInstructors,
      description: 'At least one instructor with complete profile',
    },
    {
      title: 'Course Content',
      completed: !errors.curriculum && getTotalLessons() > 0,
      description: 'Chapters and lessons',
    },
    {
      title: 'Promotional Video',
      completed: !!formData.courseInfo.promoVideo,
      description: 'Preview video for students',
      warning: !formData.courseInfo.promoVideo,
    },
  ];

  const allSectionsComplete = sections.every((section) => section.completed);
  const criticalSectionsComplete = sections
    .filter((s) => !s.warning)
    .every((section) => section.completed);

  const handleSave = async () => {
    try {
      const data = form.getValues();
      // Simply save the current state without validation
      console.log('Saving draft...', data);
      // This would typically call an API to save the draft
      toast({
        title: 'Draft Saved',
        description: 'Your course has been saved as a draft.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save draft. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handlePublish = async () => {
    if (!criticalSectionsComplete) {
      toast({
        title: 'Validation Error',
        description: 'Please complete all required sections before publishing.',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Validate the entire form
      const isValid = await form.trigger();
      if (isValid) {
        const data = form.getValues();
        console.log('Publishing course...', data);
        // This would typically call an API to publish the course
        toast({
          title: 'Course Published',
          description:
            "Your course has been published successfully! It's now live for students.",
        });
      } else {
        toast({
          title: 'Validation Error',
          description: 'Please fix all errors before publishing.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to publish course. Please try again.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="sticky top-24 space-y-6">
      {/* Publishing Actions */}
      <FormSection
        title="Publishing Options"
        description="Publish or save your course"
        icon={<Globe size={20} />}
        className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      >
        <div className="space-y-4">
          <Button
            type="button"
            onClick={handlePublish}
            disabled={!criticalSectionsComplete}
            className="w-full rounded-xl"
          >
            <Globe size={16} className="mr-2" />
            Publish Course
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleSave}
            className="w-full rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
          >
            <Save size={16} className="mr-2" />
            Save as Draft
          </Button>
        </div>
      </FormSection>

      {/* Publish Checklist */}
      <FormSection
        title="Publishing Checklist"
        description="Ensure all requirements are met"
        icon={<CheckCircle size={20} />}
        className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      >
        <div className="space-y-3">
          {sections.map((section, index) => (
            <div key={index} className="flex items-start space-x-3">
              <div className="mt-0.5">
                {section.completed ? (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-green-500">
                    <Check size={12} className="text-white" />
                  </div>
                ) : section.warning ? (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-yellow-500">
                    <AlertCircle size={12} className="text-white" />
                  </div>
                ) : (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500">
                    <X size={12} className="text-white" />
                  </div>
                )}
              </div>
              <div>
                <p className="font-medium text-foreground text-sm">
                  {section.title}
                </p>
                <p className="mt-1 text-muted-foreground text-xs">
                  {section.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {!criticalSectionsComplete && (
          <div className="mt-4 rounded-xl border-2 border-destructive/20 bg-destructive/10 p-3 backdrop-blur-sm">
            <p className="text-destructive text-sm">
              Complete required sections to publish your course.
            </p>
          </div>
        )}

        {criticalSectionsComplete && !allSectionsComplete && (
          <div className="mt-4 rounded-xl border-2 border-yellow-200 bg-yellow-50 p-3 backdrop-blur-sm">
            <p className="text-sm text-yellow-800">
              Course ready to publish! Add promotional video for better
              engagement.
            </p>
          </div>
        )}

        {allSectionsComplete && (
          <div className="mt-4 rounded-xl border-2 border-green-200 bg-green-50 p-3 backdrop-blur-sm">
            <div className="flex items-center space-x-2">
              <CheckCircle size={16} className="text-green-600" />
              <p className="font-medium text-green-800 text-sm">
                Ready to publish!
              </p>
            </div>
          </div>
        )}
      </FormSection>
    </div>
  );
};

export default PublishingSidebar;
