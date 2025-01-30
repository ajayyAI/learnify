'use client';

import { Input } from '@learnify/design-system/components/ui/input';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import type { SectionFormProps } from '../../types';

export function SectionForm({ section, onUpdate }: SectionFormProps) {
  return (
    <div className="flex-1">
      <Input
        value={section.title}
        onChange={(e) => onUpdate({ title: e.target.value })}
        placeholder="Section title"
        className="h-9 border-input bg-transparent px-3 py-2 font-medium text-lg shadow-sm focus-visible:ring-0"
      />
    </div>
  );
}

export function SectionDescription({ section, onUpdate }: SectionFormProps) {
  return (
    <div className='pr-[4.25rem] pl-[4.25rem]'>
      <Textarea
        value={section.description || ''}
        onChange={(e) => onUpdate({ description: e.target.value })}
        placeholder="Section description"
        className="min-h-[100px] resize-none border-input bg-transparent shadow-sm focus-visible:ring-0"
      />
    </div>
  );
}
