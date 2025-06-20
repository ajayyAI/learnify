'use client';

import { useEffect } from 'react';
import { useCourseFormStore } from './store/course-form-store';
import StepNavigation from './_components/shared/step-navigation';

// Step Components
import CourseInfoStep from './_components/steps/course-info';
import PricingStep from './_components/steps/pricing-access';
import CurriculumStep from './_components/steps/curriculum-structure';
import ContentUploadStep from './_components/steps/content-upload';
import InstructorStep from './_components/steps/instructor-details';
import FinalReviewStep from './_components/steps/final-review';

interface EditCourseClientProps {
  courseId: string;
  currentStepParam: string;
}

export default function EditCourseClient({ courseId, currentStepParam }: EditCourseClientProps) {
  const { 
    initializeCourse,
    steps,
    currentStep,
    isLoading 
  } = useCourseFormStore();

  useEffect(() => {
    initializeCourse(courseId);
  }, [courseId, initializeCourse]);

  const renderCurrentStep = () => {
    switch (currentStepParam) {
      case 'course-info':
        return <CourseInfoStep />;
      case 'pricing':
        return <PricingStep />;
      case 'curriculum':
        return <CurriculumStep />;
      case 'content':
        return <ContentUploadStep />;
      case 'instructors':
        return <InstructorStep />;
      case 'review':
        return <FinalReviewStep />;
      default:
        return <CourseInfoStep />;
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center space-y-4">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-muted-foreground">Loading course data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6 pb-24">
        <div className="mb-8">
          <h1 className="mb-2 font-bold text-3xl">
            {currentStep === 1 ? 'Create Course' : 'Edit Course'}
          </h1>
          <p className="text-muted-foreground">
            {steps.find(s => s.key === currentStepParam)?.description || 'Configure your course settings'}
          </p>
        </div>

        {/* Render Current Step */}
        <div className="mb-8">
          {renderCurrentStep()}
        </div>
      </div>

      {/* Step Navigation */}
      <StepNavigation />
    </div>
  );
} 