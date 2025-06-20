'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle, FileText } from 'lucide-react';
import type React from 'react';
import type {
  FieldErrors,
  UseFormRegister,
  UseFormWatch,
} from 'react-hook-form';
import type {
  Category,
  CourseFormData,
  DifficultyLevel,
  Language,
} from './types';

interface CourseBasicDetailsFormProps {
  register: UseFormRegister<CourseFormData>;
  errors: FieldErrors<CourseFormData>;
  watch: UseFormWatch<CourseFormData>;
  setValue: (field: keyof CourseFormData, value: any) => void;
}

const CourseBasicDetailsForm: React.FC<CourseBasicDetailsFormProps> = ({
  register,
  errors,
  watch,
  setValue,
}) => {
  const watchedSlug = watch('slug');

  const difficultyLevels: DifficultyLevel[] = [
    {
      value: 'beginner',
      label: 'Beginner',
      description: 'No prior experience required',
    },
    {
      value: 'intermediate',
      label: 'Intermediate',
      description: 'Some experience recommended',
    },
    {
      value: 'advanced',
      label: 'Advanced',
      description: 'Extensive experience required',
    },
  ];

  const languages: Language[] = [
    { value: 'en', label: 'English' },
    { value: 'es', label: 'Spanish' },
    { value: 'fr', label: 'French' },
    { value: 'de', label: 'German' },
    { value: 'it', label: 'Italian' },
    { value: 'pt', label: 'Portuguese' },
    { value: 'zh', label: 'Chinese' },
    { value: 'ja', label: 'Japanese' },
    { value: 'ko', label: 'Korean' },
    { value: 'ar', label: 'Arabic' },
  ];

  const categories: Category[] = [
    { value: 'development', label: 'Development' },
    { value: 'business', label: 'Business' },
    { value: 'finance', label: 'Finance & Accounting' },
    { value: 'it-software', label: 'IT & Software' },
    { value: 'office-productivity', label: 'Office Productivity' },
    { value: 'personal-development', label: 'Personal Development' },
    { value: 'design', label: 'Design' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'lifestyle', label: 'Lifestyle' },
    { value: 'photography', label: 'Photography & Video' },
    { value: 'health-fitness', label: 'Health & Fitness' },
    { value: 'music', label: 'Music' },
    { value: 'teaching', label: 'Teaching & Academics' },
  ];

  return (
    <div className="rounded-lg border bg-card p-6">
      <div className="mb-6 flex items-center space-x-2">
        <FileText size={20} className="text-primary" />
        <h2 className="font-semibold text-xl">Course Information</h2>
      </div>

      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="title">Course Title *</Label>
          <Input
            id="title"
            {...register('title', {
              required: 'Course title is required',
              minLength: {
                value: 10,
                message: 'Title must be at least 10 characters',
              },
              maxLength: {
                value: 100,
                message: 'Title must be less than 100 characters',
              },
            })}
            placeholder="Enter your course title"
          />
          {errors.title && (
            <p className="flex items-center space-x-1 text-destructive text-sm">
              <AlertCircle size={14} />
              <span>{errors.title.message}</span>
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="slug">Course URL Slug</Label>
          <div className="flex items-center space-x-2">
            <span className="text-muted-foreground text-sm">
              yoursite.com/course/
            </span>
            <Input
              id="slug"
              {...register('slug', {
                required: 'URL slug is required',
                pattern: {
                  value: /^[a-z0-9-]+$/,
                  message:
                    'Slug can only contain lowercase letters, numbers, and hyphens',
                },
              })}
              placeholder="course-url-slug"
              className="flex-1"
            />
          </div>
          {watchedSlug && (
            <p className="text-muted-foreground text-sm">
              Preview: yoursite.com/course/{watchedSlug}
            </p>
          )}
          {errors.slug && (
            <p className="flex items-center space-x-1 text-destructive text-sm">
              <AlertCircle size={14} />
              <span>{errors.slug.message}</span>
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="subtitle">Course Subtitle *</Label>
          <Input
            id="subtitle"
            {...register('subtitle', {
              required: 'Course subtitle is required',
              maxLength: {
                value: 120,
                message: 'Subtitle must be less than 120 characters',
              },
            })}
            placeholder="A brief, engaging description of your course"
          />
          {errors.subtitle && (
            <p className="flex items-center space-x-1 text-destructive text-sm">
              <AlertCircle size={14} />
              <span>{errors.subtitle.message}</span>
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Course Description *</Label>
          <Textarea
            id="description"
            rows={6}
            {...register('description', {
              required: 'Course description is required',
              minLength: {
                value: 100,
                message: 'Description must be at least 100 characters',
              },
            })}
            placeholder="Provide a detailed description of what students will learn in this course..."
            className="resize-vertical"
          />
          {errors.description && (
            <p className="flex items-center space-x-1 text-destructive text-sm">
              <AlertCircle size={14} />
              <span>{errors.description.message}</span>
            </p>
          )}
        </div>

        <div className="space-y-3">
          <Label>Difficulty Level *</Label>
          <RadioGroup
            value={watch('level')}
            onValueChange={(value) =>
              setValue(
                'level',
                value as 'beginner' | 'intermediate' | 'advanced'
              )
            }
            className="grid grid-cols-1 gap-3 md:grid-cols-3"
          >
            {difficultyLevels.map((level) => (
              <div
                key={level.value}
                className="flex items-center space-x-2 rounded-lg border p-4 transition-colors hover:bg-accent"
              >
                <RadioGroupItem value={level.value} id={level.value} />
                <div className="flex-1">
                  <Label
                    htmlFor={level.value}
                    className="cursor-pointer font-medium"
                  >
                    {level.label}
                  </Label>
                  <p className="text-muted-foreground text-sm">
                    {level.description}
                  </p>
                </div>
              </div>
            ))}
          </RadioGroup>
          {errors.level && (
            <p className="flex items-center space-x-1 text-destructive text-sm">
              <AlertCircle size={14} />
              <span>{errors.level.message}</span>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Primary Language *</Label>
            <Select
              value={watch('language')}
              onValueChange={(value) => setValue('language', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                {languages.map((lang) => (
                  <SelectItem key={lang.value} value={lang.value}>
                    {lang.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.language && (
              <p className="flex items-center space-x-1 text-destructive text-sm">
                <AlertCircle size={14} />
                <span>{errors.language.message}</span>
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Category *</Label>
            <Select
              value={watch('category')}
              onValueChange={(value) => setValue('category', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && (
              <p className="flex items-center space-x-1 text-destructive text-sm">
                <AlertCircle size={14} />
                <span>{errors.category.message}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseBasicDetailsForm;
