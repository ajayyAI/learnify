'use client';

import { RichTextEditor } from '@/components/global/rich-text-editor';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCategories } from '@/hooks/category';
import { FileText } from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

// Complete lists matching the old design
const difficultyLevels = [
  {
    value: 'BEGINNER',
    label: 'Beginner',
    description: 'No prior experience required',
  },
  {
    value: 'INTERMEDIATE',
    label: 'Intermediate',
    description: 'Some experience recommended',
  },
  {
    value: 'ADVANCED',
    label: 'Advanced',
    description: 'Extensive experience required',
  },
  {
    value: 'ALL_LEVELS',
    label: 'All Levels',
    description: 'Suitable for all learners',
  },
];

const languages = [{ value: 'en', label: 'English' }];

const CourseBasicDetailsForm: React.FC = () => {
  const { form } = useCourseForm();
  const watchedSlug = form.watch('courseInfo.slug');
  const publishStatus = form.watch('publish.publishStatus');
  const isPublished = publishStatus === 'published';

  const { data: categories = [], isLoading: categoriesLoading } =
    useCategories();

  return (
    <FormSection
      title="Course Information"
      description="Fill in the basic details of your course."
      icon={<FileText size={20} />}
      className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
    >
      <div className="space-y-6">
        <FormField
          control={form.control}
          name="courseInfo.title"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-medium text-foreground">
                Course Title *
              </FormLabel>
              <FormControl>
                <Input
                  placeholder="Enter your course title"
                  className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="courseInfo.slug"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-medium text-foreground">
                Course URL Slug
              </FormLabel>
              <FormControl>
                <div className="flex items-center space-x-2">
                  <span className="flex h-8 items-center rounded-l-xl border-2 border-r-0 bg-muted/50 px-2 text-muted-foreground text-xs backdrop-blur-sm">
                    learnify.io/course/
                  </span>
                  <Input
                    placeholder="course-url-slug"
                    className="rounded-r-xl rounded-l-none border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                    {...field}
                    disabled={isPublished}
                  />
                </div>
              </FormControl>
              {isPublished ? (
                <FormDescription>
                  The slug cannot be changed for a published course.
                </FormDescription>
              ) : (
                watchedSlug && (
                  <p className="text-muted-foreground text-sm">
                    Preview: learnify.io/course/{watchedSlug}
                  </p>
                )
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="courseInfo.subtitle"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-medium text-foreground">
                Course Subtitle *
              </FormLabel>
              <FormControl>
                <Input
                  placeholder="A brief, engaging description of your course"
                  className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="courseInfo.description"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel className="font-medium text-foreground">
                Course Description *
              </FormLabel>
              <FormControl>
                <div className="rounded-xl [&_.rich-text-editor-content-wrapper]:max-h-96 [&_.rich-text-editor-content-wrapper]:overflow-y-auto [&_.rich-text-editor:focus-within]:border-primary [&_.rich-text-editor:focus-within]:ring-2 [&_.rich-text-editor:focus-within]:ring-primary/20 [&_.rich-text-editor]:rounded-xl [&_.rich-text-editor]:border-2 [&_.rich-text-editor]:bg-background/50 [&_.rich-text-editor]:backdrop-blur-sm [&_.rich-text-editor_.border]:border-primary/20">
                  <RichTextEditor
                    value={field.value || ''}
                    onChange={field.onChange}
                    error={fieldState.error?.message}
                    mode="full"
                    placeholder="Provide a detailed description of what students will learn in this course. Use formatting to make it engaging and easy to read..."
                  />
                </div>
              </FormControl>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="courseInfo.level"
          render={({ field }) => (
            <FormItem className="space-y-4">
              <FormLabel className="font-medium text-foreground">
                Difficulty Level *
              </FormLabel>
              <FormControl>
                <RadioGroup
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                  {difficultyLevels.map((level) => (
                    <label
                      key={level.value}
                      htmlFor={level.value}
                      className="flex cursor-pointer items-start space-x-3 rounded-xl border bg-background/40 p-4 transition-colors duration-200 hover:border-primary/30 hover:bg-background/60 has-[:checked]:border-primary/50 has-[:checked]:bg-primary/10 "
                    >
                      {/* keep the real input for a11y, but hide it visually */}
                      <RadioGroupItem
                        id={level.value}
                        value={level.value}
                        className="sr-only"
                      />

                      <div className="flex-1">
                        <span className="font-medium text-foreground">
                          {level.label}
                        </span>
                        <p className="text-muted-foreground text-sm">
                          {level.description}
                        </p>
                      </div>
                    </label>
                  ))}
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="courseInfo.language"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-medium text-foreground">
                  Primary Language *
                </FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:ring-2 focus:ring-primary/20">
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="rounded-xl border-2 bg-background/95 backdrop-blur-sm">
                    {languages.map((lang) => (
                      <SelectItem
                        key={lang.value}
                        value={lang.value}
                        className="rounded-lg"
                      >
                        {lang.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="courseInfo.category"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-medium text-foreground">
                  Category *
                </FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:ring-2 focus:ring-primary/20">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="rounded-xl border-2 bg-background/95 backdrop-blur-sm">
                    {categoriesLoading && (
                      <div className="p-2 text-center text-muted-foreground text-sm">
                        Loading categories...
                      </div>
                    )}
                    {categories.map((cat) => (
                      <SelectItem
                        key={cat.id}
                        value={cat.id}
                        className="rounded-lg"
                      >
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </FormSection>
  );
};

export default CourseBasicDetailsForm;
