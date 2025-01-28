'use client';

import type { Section } from '@learnify/types';
import { useState } from 'react';

export function useSection(
  sections: Section[],
  onSectionsChange: (sections: Section[]) => void
) {
  const [expandedSections, setExpandedSections] = useState<string[]>([]);

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const addSection = () => {
    const newSection: Section = {
      id: `temp-${Date.now()}`,
      courseId: '',
      title: 'New Section',
      description: '',
      position: sections.length,
      contents: [],
    };
    onSectionsChange([...sections, newSection]);
    setExpandedSections((prev) => [...prev, newSection.id]);
  };

  const updateSection = (sectionId: string, updates: Partial<Section>) => {
    onSectionsChange(
      sections.map((section) =>
        section.id === sectionId ? { ...section, ...updates } : section
      )
    );
  };

  const deleteSection = (sectionId: string) => {
    onSectionsChange(sections.filter((section) => section.id !== sectionId));
    setExpandedSections((prev) => prev.filter((id) => id !== sectionId));
  };

  return {
    expandedSections,
    toggleSection,
    addSection,
    updateSection,
    deleteSection,
  };
}
