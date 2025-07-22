'use client';

import { useAdminCourse } from '@/hooks/course-form/use-admin-course';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import CourseContentSection from './course-content-section';
import CourseOverviewSection from './course-overview-section';
import InstructorSection from './instructor-section';
import PricingSection from './pricing-section';
import PromotionalVideoSection from './promotional-video-section';
import PublishingSidebar from './publishing-sidebar';

const FinalReviewStep: React.FC = () => {
  // Get course data to check if it's published
  const { courseId } = useCourseForm();
  const { data: course } = useAdminCourse(courseId);

  const isPublished = course?.status === 'PUBLISHED';

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-bold text-3xl">
          {isPublished ? 'Course Review & Management' : 'Review & Publish'}
        </h1>
        <p className="text-muted-foreground">
          {isPublished
            ? 'Review your published course content and settings'
            : 'Review your course content and settings before publishing'}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
        {/* Main Content Area */}
        <div className="space-y-8 lg:col-span-2">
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
