'use client';

import { Badge } from '@/components/ui/badge';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Tag, X } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const popularTags = [
  'JavaScript',
  'React',
  'Node.js',
  'Python',
  'Web Development',
  'Frontend',
  'Backend',
  'Full Stack',
  'API',
  'Database',
  'MongoDB',
  'SQL',
  'CSS',
  'HTML',
  'TypeScript',
  'Vue.js',
  'Angular',
  'Express.js',
  'REST API',
  'GraphQL',
  'DevOps',
  'AWS',
  'Docker',
  'Kubernetes',
  'Git',
  'Testing',
  'Machine Learning',
  'Data Science',
  'AI',
  'Mobile Development',
  'iOS',
  'Android',
  'Flutter',
  'React Native',
  'UI/UX',
  'Design',
  'Figma',
  'Photoshop',
  'Marketing',
  'SEO',
  'Business',
  'Entrepreneurship',
  'Finance',
  'Accounting',
  'Project Management',
  'Leadership',
];

const CourseTagsInput: React.FC = () => {
  const { form } = useCourseForm();
  const [tagInput, setTagInput] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  return (
    <FormField
      control={form.control}
      name="courseInfo.tags"
      render={({ field }) => {
        const currentTags = field.value || [];

        const handleTagInputChange = (
          e: React.ChangeEvent<HTMLInputElement>
        ) => {
          const value = e.target.value;
          setTagInput(value);

          if (value.length > 0) {
            const filtered = popularTags.filter(
              (tag) =>
                tag.toLowerCase().includes(value.toLowerCase()) &&
                !currentTags.includes(tag)
            );
            setSuggestions(filtered.slice(0, 8));
            setShowSuggestions(true);
          } else {
            setShowSuggestions(false);
          }
        };

        const addTag = (tag: string) => {
          if (tag && !currentTags.includes(tag) && currentTags.length < 10) {
            const newTags = [...currentTags, tag];
            field.onChange(newTags);
            setTagInput('');
            setShowSuggestions(false);
          }
        };

        const removeTag = (tagToRemove: string) => {
          const newTags = currentTags.filter((tag) => tag !== tagToRemove);
          field.onChange(newTags);
        };

        const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (tagInput.trim()) {
              addTag(tagInput.trim());
            }
          } else if (
            e.key === 'Backspace' &&
            !tagInput &&
            currentTags.length > 0
          ) {
            removeTag(currentTags[currentTags.length - 1]);
          }
        };

        return (
          <FormSection
            title="Course Tags"
            description="Add tags to help students find your course. You can add up to 10 tags."
            icon={<Tag size={20} />}
            className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
          >
            <FormItem>
              <FormLabel className="font-medium text-foreground">
                Tags
              </FormLabel>
              {currentTags.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-2">
                  {currentTags.map((tag, index) => (
                    <Badge
                      key={index}
                      variant="secondary"
                      className="rounded-full bg-primary/10 px-4 py-2 text-primary backdrop-blur-sm"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-2 rounded-full p-1 transition-colors hover:bg-primary/20"
                      >
                        <X size={12} />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              <FormControl>
                <div className="relative">
                  <Input
                    type="text"
                    value={tagInput}
                    onChange={handleTagInputChange}
                    onKeyDown={handleKeyPress}
                    onFocus={() => tagInput && setShowSuggestions(true)}
                    onBlur={() =>
                      setTimeout(() => setShowSuggestions(false), 200)
                    }
                    placeholder={
                      currentTags.length >= 10
                        ? 'Maximum 10 tags reached'
                        : 'Type a tag and press Enter'
                    }
                    disabled={currentTags.length >= 10}
                    className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute top-full right-0 left-0 z-10 mt-2 max-h-48 overflow-y-auto rounded-xl border-2 bg-background/95 shadow-lg backdrop-blur-sm">
                      {suggestions.map((suggestion, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => addTag(suggestion)}
                          className="w-full px-4 py-3 text-left text-foreground transition-all duration-200 first:rounded-t-xl last:rounded-b-xl hover:bg-accent/50"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </FormControl>
              <div className="mt-3 flex items-center justify-between">
                <p className="text-muted-foreground text-xs">
                  Press Enter to add a tag, or select from suggestions
                </p>
                <span
                  className={`text-xs ${
                    currentTags.length >= 10
                      ? 'text-yellow-600'
                      : 'text-muted-foreground'
                  }`}
                >
                  {currentTags.length}/10 tags
                </span>
              </div>
              <FormMessage />
            </FormItem>

            {currentTags.length < 10 && (
              <div className="mt-6">
                <p className="mb-3 text-muted-foreground text-sm">
                  Popular tags:
                </p>
                <div className="flex flex-wrap gap-2">
                  {popularTags
                    .slice(0, 12)
                    .filter((tag) => !currentTags.includes(tag))
                    .map((tag, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => addTag(tag)}
                        className="rounded-full border-2 bg-background/30 px-4 py-2 text-muted-foreground text-xs backdrop-blur-sm transition-all duration-200 hover:border-primary/50 hover:bg-background hover:text-foreground"
                      >
                        {tag}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </FormSection>
        );
      }}
    />
  );
};

export default CourseTagsInput;
