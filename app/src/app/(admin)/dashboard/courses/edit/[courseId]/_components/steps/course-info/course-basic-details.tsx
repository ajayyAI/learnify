'use client';

import { RichTextEditor } from '@/components/global/rich-text-editor';
import {
  FormControl,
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
import { FileText } from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

// Complete lists matching the old design
const difficultyLevels = [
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

const languages = [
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

const categories = [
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

const CourseBasicDetailsForm: React.FC = () => {
  const { form } = useCourseForm();
  const watchedSlug = form.watch('courseInfo.slug');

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
                  <span className="flex h-12 items-center rounded-l-xl border-2 border-r-0 bg-muted/50 px-4 text-muted-foreground text-sm backdrop-blur-sm">
                    learnify.io/course/
                  </span>
                  <Input
                    placeholder="course-url-slug"
                    className="rounded-r-xl rounded-l-none border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                    {...field}
                  />
                </div>
              </FormControl>
              {watchedSlug && (
                <p className="text-muted-foreground text-sm">
                  Preview: learnify.io/course/{watchedSlug}
                </p>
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
                <div className="rounded-xl [&_.rich-text-editor:focus-within]:border-primary [&_.rich-text-editor:focus-within]:ring-2 [&_.rich-text-editor:focus-within]:ring-primary/20 [&_.rich-text-editor]:rounded-xl [&_.rich-text-editor]:border-2 [&_.rich-text-editor]:bg-background/50 [&_.rich-text-editor]:backdrop-blur-sm [&_.rich-text-editor_.border]:border-primary/20">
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
                  className="grid grid-cols-1 gap-4 md:grid-cols-3"
                >
                  {difficultyLevels.map((level) => (
                    <FormItem
                      key={level.value}
                      className="flex items-center space-x-3 rounded-xl border-2 bg-background/30 p-4 transition-all duration-200 hover:border-primary/50 hover:bg-background/50 data-[state=checked]:border-primary data-[state=checked]:bg-primary/5"
                    >
                      <FormControl>
                        <RadioGroupItem value={level.value} id={level.value} />
                      </FormControl>
                      <div className="flex-1">
                        <FormLabel
                          htmlFor={level.value}
                          className="cursor-pointer font-medium text-foreground"
                        >
                          {level.label}
                        </FormLabel>
                        <p className="text-muted-foreground text-sm">
                          {level.description}
                        </p>
                      </div>
                    </FormItem>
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
                    {categories.map((cat) => (
                      <SelectItem
                        key={cat.value}
                        value={cat.value}
                        className="rounded-lg"
                      >
                        {cat.label}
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
