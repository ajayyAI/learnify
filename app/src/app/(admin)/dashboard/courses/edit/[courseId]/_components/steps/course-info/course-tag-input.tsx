'use client';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tag, X } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import type {
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';
import type { CourseFormData } from './types';

interface CourseTagsInputProps {
  register: UseFormRegister<CourseFormData>;
  setValue: UseFormSetValue<CourseFormData>;
  watch: UseFormWatch<CourseFormData>;
}

const CourseTagsInput: React.FC<CourseTagsInputProps> = ({
  register,
  setValue,
  watch,
}) => {
  const [tagInput, setTagInput] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const currentTags = watch('tags') || [];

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

  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
      setValue('tags', newTags);
      setTagInput('');
      setShowSuggestions(false);
    }
  };

  const removeTag = (tagToRemove: string) => {
    const newTags = currentTags.filter((tag) => tag !== tagToRemove);
    setValue('tags', newTags);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (tagInput.trim()) {
        addTag(tagInput.trim());
      }
    } else if (e.key === 'Backspace' && !tagInput && currentTags.length > 0) {
      removeTag(currentTags[currentTags.length - 1]);
    }
  };

  const handleSuggestionClick = (tag: string) => {
    addTag(tag);
  };

  return (
    <div className="rounded-lg border bg-card p-6">
      <div className="mb-4 flex items-center space-x-2">
        <Tag size={20} className="text-primary" />
        <h3 className="font-semibold text-lg">Course Tags</h3>
      </div>

      <p className="mb-4 text-muted-foreground text-sm">
        Add tags to help students find your course. You can add up to 10 tags.
      </p>

      {currentTags.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {currentTags.map((tag, index) => (
            <Badge key={index} variant="secondary" className="px-3 py-1">
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="ml-1 rounded-full p-0.5 transition-colors hover:bg-muted"
              >
                <X size={12} />
              </button>
            </Badge>
          ))}
        </div>
      )}

      <div className="relative">
        <Input
          type="text"
          value={tagInput}
          onChange={handleTagInputChange}
          onKeyDown={handleKeyPress}
          onFocus={() => tagInput && setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          placeholder={
            currentTags.length >= 10
              ? 'Maximum 10 tags reached'
              : 'Type a tag and press Enter'
          }
          disabled={currentTags.length >= 10}
        />

        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute top-full right-0 left-0 z-10 mt-1 max-h-48 overflow-y-auto rounded-lg border bg-popover shadow-lg">
            {suggestions.map((suggestion, index) => (
              <button
                key={index}
                type="button"
                onClick={() => handleSuggestionClick(suggestion)}
                className="w-full px-4 py-2 text-left transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-accent"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <p className="text-muted-foreground text-xs">
          Press Enter to add a tag, or select from suggestions
        </p>
        <span
          className={`text-xs ${currentTags.length >= 10 ? 'text-yellow-600' : 'text-muted-foreground'}`}
        >
          {currentTags.length}/10 tags
        </span>
      </div>

      {currentTags.length < 10 && (
        <div className="mt-4">
          <p className="mb-2 text-muted-foreground text-sm">Popular tags:</p>
          <div className="flex flex-wrap gap-2">
            {popularTags
              .slice(0, 12)
              .filter((tag) => !currentTags.includes(tag))
              .map((tag, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => addTag(tag)}
                  className="rounded-full border px-3 py-1 text-xs transition-colors hover:bg-accent"
                >
                  {tag}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseTagsInput;
