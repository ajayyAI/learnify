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
  const { setValue, getValues } = form;

  // Watch values from the form
  const title = useWatch({ control: form.control, name: 'courseInfo.title' });
  const isPublished = useWatch({
    control: form.control,
    name: 'publish.publishStatus',
  }) as 'published' | 'draft';

  // Debounce the title to prevent excessive slug generation
  const debouncedTitle = useDebounce(title, 300);

  const generateSlug = useCallback((title: string) => {
    if (!title) return '';
    return title
      .toLowerCase()
      .replace(/&/g, 'and')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }, []);

  // Auto-generate slug from debounced title, but only for draft courses
  useEffect(() => {
    // Only run if the title is valid and the course is not published
    if (debouncedTitle && isPublished !== 'published') {
      const currentSlug = getValues('courseInfo.slug');
      const currentTitle = getValues('courseInfo.title');
      const generatedSlugFromCurrentTitle = generateSlug(currentTitle);

      // We only auto-update the slug if the user hasn't manually changed it.
      // We infer this by checking if the current slug was likely generated from the current title value.
      if (!currentSlug || currentSlug === generatedSlugFromCurrentTitle) {
        const newSlug = generateSlug(debouncedTitle);
        // Only update if the slug actually changes to avoid unnecessary dirty state
        if (newSlug !== currentSlug) {
          setValue('courseInfo.slug', newSlug, {
            shouldValidate: true,
            shouldDirty: false, // Don't mark as dirty for auto-generated changes
          });
        }
      }
    }
  }, [debouncedTitle, isPublished, setValue, generateSlug, getValues]);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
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
