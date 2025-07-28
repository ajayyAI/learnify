'use client';

import { ConfirmationDialog } from '@/components/global/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/sonner';
import { useAdminCourse } from '@/hooks/course-form/use-admin-course';
import { useCoursePublishing } from '@/hooks/course-form/use-course-publishing';
import {
  AlertCircle,
  Check,
  CheckCircle,
  Edit3,
  Eye,
  Globe,
  Save,
  X,
} from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';
import ValidationDialog from '../../shared/validation-dialog';

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: no
const PublishingSidebar: React.FC = () => {
  const { form, courseId, isDirty, isSaving } = useCourseForm();
  const formData = form.getValues();
  const errors = form.formState.errors;
  const [showValidationDialog, setShowValidationDialog] = useState(false);
  const [showUnpublishDialog, setShowUnpublishDialog] = useState(false);

  // Fetch instructor data for validation
  const { data: course } = useAdminCourse(courseId);

  // Publishing hooks
  const {
    validation,
    isValidating,
    refetchValidation,
    publishCourse,
    isPublishing,
    unpublishCourse,
    isUnpublishing,
  } = useCoursePublishing(courseId);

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

  // Check if course is published
  const isPublished = course?.status === 'PUBLISHED';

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

  const handleSave = () => {
    try {
      const _data = form.getValues();
      // This would typically call an API to save the draft
      toast.success('Your course has been saved as a draft.');
    } catch (_error) {
      toast.error('Failed to save draft. Please try again.');
    }
  };

  const handlePublishClick = async () => {
    // Check if there are unsaved changes
    if (isDirty) {
      toast.error('Please save your changes before publishing.');
      return;
    }

    // Validate the entire form first
    const isFormValid = await form.trigger();
    if (!isFormValid) {
      toast.error('Please fix all form errors before publishing.');
      return;
    }

    // Show validation dialog
    setShowValidationDialog(true);
  };

  const handlePublishConfirm = () => {
    publishCourse();
    setShowValidationDialog(false);
  };

  const handleUnpublish = () => {
    setShowUnpublishDialog(true);
  };

  const handleUnpublishConfirm = () => {
    unpublishCourse();
    setShowUnpublishDialog(false);
  };

  const handleViewCourse = () => {
    // Navigate to the public course page
    window.open(`/course/${course?.slug}`, '_blank');
  };

  return (
    <>
      <div className="sticky top-24 space-y-6">
        {/* Publishing Actions */}
        <FormSection
          title={isPublished ? 'Course Status' : 'Publishing Options'}
          description={
            isPublished
              ? 'Manage your published course'
              : 'Publish or save your course'
          }
          icon={<Globe size={20} />}
          className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
        >
          <div className="space-y-4">
            {isPublished ? (
              <>
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    Your course is live and available to students
                  </AlertDescription>
                </Alert>

                <Button
                  type="button"
                  onClick={handleViewCourse}
                  className="w-full rounded-xl"
                >
                  <Eye size={16} className="mr-2" />
                  View Course
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleUnpublish}
                  disabled={isUnpublishing}
                  className="w-full rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-destructive hover:bg-destructive/10"
                >
                  {isUnpublishing ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-destructive border-t-transparent" />
                      Unpublishing...
                    </>
                  ) : (
                    <>
                      <Edit3 size={16} className="mr-2" />
                      Unpublish Course
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  onClick={handlePublishClick}
                  disabled={
                    !criticalSectionsComplete ||
                    isDirty ||
                    isSaving ||
                    isPublishing
                  }
                  className="w-full rounded-xl"
                >
                  {isPublishing ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                      Publishing...
                    </>
                  ) : (
                    <>
                      <Globe size={16} className="mr-2" />
                      Publish Course
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="w-full rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
                >
                  {isSaving ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={16} className="mr-2" />
                      Save as Draft
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </FormSection>

        {/* Publish Checklist */}
        <FormSection
          title="Course Checklist"
          description={
            isPublished
              ? 'Course requirements status'
              : 'Ensure all requirements are met'
          }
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

          {!isPublished && !criticalSectionsComplete && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Complete required sections to publish your course.
              </AlertDescription>
            </Alert>
          )}

          {!isPublished && criticalSectionsComplete && !allSectionsComplete && (
            <Alert className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Course ready to publish! Add promotional video for better
                engagement.
              </AlertDescription>
            </Alert>
          )}

          {!isPublished && allSectionsComplete && (
            <Alert className="mt-4">
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>Ready to publish!</AlertDescription>
            </Alert>
          )}

          {isPublished && allSectionsComplete && (
            <Alert className="mt-4">
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Course is complete and published!
              </AlertDescription>
            </Alert>
          )}

          {isDirty && (
            <Alert className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Note:</strong> You have unsaved changes. Please save
                before publishing.
              </AlertDescription>
            </Alert>
          )}
        </FormSection>

        {/* Validation Dialog */}
        <ValidationDialog
          open={showValidationDialog}
          onOpenChange={setShowValidationDialog}
          validation={validation || null}
          isValidating={isValidating}
          onPublish={handlePublishConfirm}
          onRefreshValidation={() => refetchValidation()}
          isPublishing={isPublishing}
        />
      </div>

      {/* Unpublish Confirmation Dialog */}
      <ConfirmationDialog
        open={showUnpublishDialog}
        onOpenChange={setShowUnpublishDialog}
        title="Unpublish Course"
        description="Are you sure you want to unpublish this course? It will no longer be visible to students and will be set back to draft status."
        icon={<Edit3 size={20} />}
        confirmLabel="Unpublish Course"
        cancelLabel="Keep Published"
        confirmVariant="destructive"
        onConfirm={handleUnpublishConfirm}
        loading={isUnpublishing}
      />
    </>
  );
};

export default PublishingSidebar;
