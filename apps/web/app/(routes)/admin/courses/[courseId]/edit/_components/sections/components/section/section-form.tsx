'use client';

import { useDebounce } from '@/hooks/use-debounce';
import { Input } from '@learnify/design-system/components/ui/input';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { useEffect, useRef, useState } from 'react';
import type { SectionFormProps } from '../../types';

const DEBOUNCE_DELAY = 500; // 500ms delay

export function SectionForm({ section, onUpdate }: SectionFormProps) {
  const [title, setTitle] = useState(section.title);
  const [isTyping, setIsTyping] = useState(false);
  const debouncedTitle = useDebounce(title, DEBOUNCE_DELAY);
  const prevTitleRef = useRef(section.title);

  // Reset local state when section changes
  useEffect(() => {
    if (section.title !== prevTitleRef.current) {
      setTitle(section.title);
      prevTitleRef.current = section.title;
    }
  }, [section.title]);

  // Handle debounced updates
  useEffect(() => {
    if (
      !isTyping &&
      debouncedTitle !== section.title &&
      debouncedTitle.trim()
    ) {
      onUpdate({ title: debouncedTitle });
    }
  }, [debouncedTitle, onUpdate, section.title, isTyping]);

  return (
    // biome-ignore lint/nursery/noStaticElementInteractions: <explanation>
    // biome-ignore lint/a11y/useKeyWithClickEvents: <explanation>
    <div className="flex-1" onClick={(e) => e.stopPropagation()}>
      <Input
        value={title}
        onChange={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsTyping(true);
          setTitle(e.target.value);
        }}
        onBlur={() => {
          setIsTyping(false);
          if (title.trim() && title !== section.title) {
            onUpdate({ title: title.trim() });
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.blur();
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
  const [isTyping, setIsTyping] = useState(false);
  const debouncedDescription = useDebounce(description, DEBOUNCE_DELAY);
  const prevDescriptionRef = useRef(section.description);

  // Reset local state when section changes
  useEffect(() => {
    if (section.description !== prevDescriptionRef.current) {
      setDescription(section.description || '');
      prevDescriptionRef.current = section.description;
    }
  }, [section.description]);

  // Handle debounced updates
  useEffect(() => {
    if (!isTyping && debouncedDescription !== section.description) {
      onUpdate({ description: debouncedDescription });
    }
  }, [debouncedDescription, onUpdate, section.description, isTyping]);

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
          setIsTyping(true);
          setDescription(e.target.value);
        }}
        onBlur={() => {
          setIsTyping(false);
          if (description !== section.description) {
            onUpdate({ description });
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.blur();
          }
        }}
        placeholder="Section description"
        className="min-h-[100px] resize-none border-input bg-transparent shadow-sm focus-visible:ring-0"
      />
    </div>
  );
}
