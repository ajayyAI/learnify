'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useCourseFormStore, type CourseBasicInfo } from '../../../store/course-form-store';

// Import existing components (we'll update these to use the store)
import CourseBasicDetailsForm from './course-basic-details';
import CourseTagsInput from './course-tag-input';
import CourseThumbnailUpload from './course-thumbnail-upload';
import LearningObjectives from './learning-objectives';
import Prerequisites from './prerequisites';

// Validation schema
const courseInfoSchema = z.object({
  title: z.string().min(10, 'Title must be at least 10 characters').max(100),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .regex(
      /^[a-z0-9-]+$/,
      'Slug can only contain lowercase letters, numbers, and hyphens'
    ),
  subtitle: z.string().min(1, 'Subtitle is required').max(120),
  description: z
    .string()
    .min(100, 'Description must be at least 100 characters'),
  level: z.enum(['beginner', 'intermediate', 'advanced'], {
    required_error: 'Please select a difficulty level',
  }),
  language: z.string().min(1, 'Please select a language'),
  category: z.string().min(1, 'Please select a category'),
  tags: z.array(z.string()).max(10),
  learningObjectives: z
    .array(z.string().min(1, 'Objective cannot be empty'))
    .min(1, 'At least one learning objective is required'),
  prerequisites: z.array(z.string()),
  thumbnail: z.any().optional(),
});

const CourseInfoStep: React.FC = () => {
  const { 
    courseInfo, 
    updateCourseInfo,
    setStepValid,
    setStepCompleted 
  } = useCourseFormStore();

  const {
    register,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<CourseBasicInfo>({
    resolver: zodResolver(courseInfoSchema),
    mode: 'onChange',
    defaultValues: courseInfo,
  });

  const watchedValues = watch();
  const watchedTitle = watch('title');

  // Auto-generate slug from title
  useEffect(() => {
    if (watchedTitle) {
      const slug = watchedTitle
        .toLowerCase()
        .replace(/&/g, 'and')
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      setValue('slug', slug, { shouldValidate: true });
    }
  }, [watchedTitle, setValue]);

  // Update store when form values change
  useEffect(() => {
    updateCourseInfo(watchedValues);
  }, [watchedValues, updateCourseInfo]);

  // Update step validation status
  useEffect(() => {
    setStepValid(1, isValid);
    if (isValid) {
      setStepCompleted(1, true);
    }
  }, [isValid, setStepValid, setStepCompleted]);

  const handleThumbnailChange = (file: File | null, preview: string | null) => {
    setValue('thumbnail', file);
    updateCourseInfo({ thumbnail: file });
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <CourseBasicDetailsForm
            register={register}
            errors={errors}
            watch={watch}
            setValue={setValue}
          />
          
          <CourseTagsInput
            register={register}
            setValue={setValue}
            watch={watch}
          />
          
          <LearningObjectives
            register={register}
            setValue={setValue}
            watch={watch}
            errors={errors}
          />
          
          <Prerequisites
            register={register}
            setValue={setValue}
            watch={watch}
            errors={errors}
          />
        </div>

        <div className="lg:col-span-1">
          <CourseThumbnailUpload
            onThumbnailChange={handleThumbnailChange}
            preview={null} // We'll implement preview handling in the store
            existingThumbnailUrl={null} // For existing courses
          />
        </div>
      </div>
    </div>
  );
};

export default CourseInfoStep; 