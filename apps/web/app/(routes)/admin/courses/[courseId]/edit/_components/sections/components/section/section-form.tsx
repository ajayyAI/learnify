'use client';

import { useDebounce } from '@/hooks/use-debounce';
import { Input } from '@learnify/design-system/components/ui/input';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { useEffect, useState } from 'react';
import type { SectionFormProps } from '../../types';

const DEBOUNCE_DELAY = 500; // 500ms delay

export function SectionForm({ section, onUpdate }: SectionFormProps) {
  const [title, setTitle] = useState(section.title);
  const debouncedTitle = useDebounce(title, DEBOUNCE_DELAY);

  useEffect(() => {
    if (debouncedTitle !== section.title) {
      onUpdate({ title: debouncedTitle });
    }
  }, [debouncedTitle, onUpdate, section.title]);

  return (
    // biome-ignore lint/nursery/noStaticElementInteractions: <explanation>
    // biome-ignore lint/a11y/useKeyWithClickEvents: <explanation>
    <div className="flex-1" onClick={(e) => e.stopPropagation()}>
      <Input
        value={title}
        onChange={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setTitle(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        placeholder="Section title"
        className="h-9 border-input bg-transparent px-3 py-2 font-medium text-lg shadow-sm focus-visible:ring-0"
      />
    </div>
  );
}

export function SectionDescription({ section, onUpdate }: SectionFormProps) {
  const [description, setDescription] = useState(section.description || '');
  const debouncedDescription = useDebounce(description, DEBOUNCE_DELAY);

  useEffect(() => {
    if (debouncedDescription !== section.description) {
      onUpdate({ description: debouncedDescription });
    }
  }, [debouncedDescription, onUpdate, section.description]);

  return (
    // biome-ignore lint/nursery/noStaticElementInteractions: <explanation>
    // biome-ignore lint/a11y/useKeyWithClickEvents: <explanation>
    <div
      className="pr-[4.25rem] pl-[4.25rem]"
      onClick={(e) => e.stopPropagation()}
    >
      <Textarea
        value={description}
        onChange={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDescription(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        placeholder="Section description"
        className="min-h-[100px] resize-none border-input bg-transparent shadow-sm focus-visible:ring-0"
      />
    </div>
  );
}
