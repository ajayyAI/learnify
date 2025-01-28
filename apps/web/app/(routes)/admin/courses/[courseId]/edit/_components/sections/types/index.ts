import type { Content, Section } from '@learnify/types';
import type * as React from 'react';

export interface SectionCardProps {
  section: Section;
  index: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onUpdate: (updates: Partial<Section>) => void;
  onDelete: () => void;
  children?: React.ReactNode;
}

export interface SectionFormProps {
  section: Section;
  onUpdate: (updates: Partial<Section>) => void;
}

export interface ContentCardProps {
  section: Section;
  content: Content;
  index: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onUpdate: (updates: Partial<Content>) => void;
  onDelete: () => void;
}

export interface ContentHeaderProps {
  content: Content;
  onUpdate: (updates: Partial<Content>) => void;
  onDelete: () => void;
}

export interface ContentFormProps {
  content: Content;
  onUpdate: (updates: Partial<Content>) => void;
}

export interface ContentTypeFieldProps {
  content: Content;
  onUpdate: (updates: Partial<Content>) => void;
}
