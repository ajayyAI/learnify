'use client';

import { useDebounce } from '@/hooks/use-debounce';
import { useCallback, useEffect } from 'react';
import { useWatch } from 'react-hook-form';
import { useCourseForm } from '../../shared/course-edit/form-context';
import CourseBasicDetailsForm from './course-basic-details';
import CourseTagsInput from './course-tag-input';
import CourseThumbnailUpload from './course-thumbnail-upload';
import LearningObjectives from './learning-objectives';
import Prerequisites from './prerequisites';
import PromotionalVideoUpload from './promotional-video-upload';

const CourseInfoStep = () => {
  const { form } = useCourseForm();
  const { setValue } = form;

  const title = useWatch({
    control: form.control,
    name: 'courseInfo.title',
  });

  // Debounce the title to prevent excessive slug generation
  const debouncedTitle = useDebounce(title, 300);

  const generateSlug = useCallback((title: string) => {
    return title
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }, []);

  // Auto-generate slug from debounced title
  useEffect(() => {
    if (debouncedTitle) {
      const slug = generateSlug(debouncedTitle);
      setValue('courseInfo.slug', slug, { shouldValidate: true });
    }
  }, [debouncedTitle, setValue, generateSlug]);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <CourseBasicDetailsForm />
          <LearningObjectives />
          <Prerequisites />
          <CourseTagsInput />
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-24 h-fit space-y-6">
            <CourseThumbnailUpload />
            <PromotionalVideoUpload />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseInfoStep;
