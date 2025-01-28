'use client';

import {
  type Content,
  ContentState,
  ContentType,
  type Section,
} from '@learnify/types';
import { useState } from 'react';

export function useContent(
  sections: Section[],
  onSectionsChange: (sections: Section[]) => void
) {
  const [expandedContents, setExpandedContents] = useState<string[]>([]);

  const toggleContent = (contentId: string) => {
    setExpandedContents((prev) =>
      prev.includes(contentId)
        ? prev.filter((id) => id !== contentId)
        : [...prev, contentId]
    );
  };

  const addContent = (sectionId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return;

    const newContent: Content = {
      id: `temp-${Date.now()}`,
      sectionId,
      title: 'New Content',
      description: '',
      type: ContentType.VIDEO,
      position: section.contents?.length || 0,
      state: ContentState.DRAFT,
      isPreview: false,
      isFree: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      videoId: '',
      duration: 0,
    };

    updateSection(sectionId, {
      contents: [...(section.contents || []), newContent],
    });
    setExpandedContents((prev) => [...prev, newContent.id]);
  };

  const updateContent = (
    sectionId: string,
    contentId: string,
    updates: Partial<Content>
  ) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section || !section.contents) return;

    const updatedContents = section.contents.map((content) =>
      content.id === contentId ? { ...content, ...updates } : content
    );

    updateSection(sectionId, { contents: updatedContents as Content[] });
  };

  const deleteContent = (sectionId: string, contentId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section || !section.contents) return;

    const updatedContents = section.contents.filter(
      (content) => content.id !== contentId
    );

    updateSection(sectionId, { contents: updatedContents as Content[] });
    setExpandedContents((prev) => prev.filter((id) => id !== contentId));
  };

  const updateSection = (sectionId: string, updates: Partial<Section>) => {
    onSectionsChange(
      sections.map((section) =>
        section.id === sectionId ? { ...section, ...updates } : section
      )
    );
  };

  return {
    expandedContents,
    toggleContent,
    addContent,
    updateContent,
    deleteContent,
  };
}
