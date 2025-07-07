'use client';

import { AlertCircle } from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import CourseContentSection from './course-content-section';
import CourseOverviewSection from './course-overview-section';
import InstructorSection from './instructor-section';
import PricingSection from './pricing-section';
import PromotionalVideoSection from './promotional-video-section';
import PublishingSidebar from './publishing-sidebar';

const FinalReviewStep: React.FC = () => {
  const { form } = useCourseForm();
  const formData = form.getValues();

  // Validation helper
  const validationErrors: string[] = [];
  if (formData.curriculum.chapters.length === 0)
    validationErrors.push('Course has no content');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-bold text-3xl">Review & Publish</h1>
        <p className="text-muted-foreground">
          Review your course content and settings before publishing
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
        {/* Main Content Area */}
        <div className="space-y-8 lg:col-span-2">
          {/* Validation Summary */}
          {validationErrors.length > 0 && (
            <div className="rounded-xl border-2 border-destructive/20 bg-destructive/10 p-6 backdrop-blur-sm">
              <h2 className="flex items-center font-medium text-destructive text-lg">
                <AlertCircle size={20} className="mr-2" />
                Required items missing
              </h2>
              <p className="mt-1 mb-4 text-muted-foreground">
                Please fix the following issues before publishing your course:
              </p>
              <ul className="list-inside list-disc space-y-1">
                {validationErrors.map((error, index) => (
                  <li key={index} className="text-destructive">
                    {error}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Course Sections */}
          <CourseOverviewSection />
          <PricingSection />
          <InstructorSection />
          <CourseContentSection />
          <PromotionalVideoSection />
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          <PublishingSidebar />
        </div>
      </div>
    </div>
  );
};

export default FinalReviewStep;
