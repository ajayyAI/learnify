import type { Section } from '@learnify/types';
import type * as React from 'react';

export interface SectionCardProps {
  section: Section;
  index: number;
  isExpanded: boolean;
  isPending?: boolean;
  onToggleExpand: () => void;
  onUpdate: (updates: Partial<Section>) => void;
  onDelete: () => void;
  children?: React.ReactNode;
}

export interface SectionFormProps {
  section: Section;
  onUpdate: (updates: Partial<Section>) => void;
}
