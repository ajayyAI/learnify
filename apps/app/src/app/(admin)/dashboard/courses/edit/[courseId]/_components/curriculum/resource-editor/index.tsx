'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { useState } from 'react';
import type { Resource, ResourceEditorProps } from '../types';
import { AddResourceForm } from './resource-form';
import { ResourceList } from './resourse-list';

export function ResourceEditor({
  resources,
  onSave,
  onCancel,
}: ResourceEditorProps) {
  const [currentResources, setCurrentResources] = useState(resources);

  const handleAddResource = (newResource: Resource) => {
    setCurrentResources([...currentResources, newResource]);
  };

  const handleRemoveResource = (id: string) => {
    setCurrentResources(
      currentResources.filter((resource) => resource.id !== id)
    );
  };

  return (
    <div className="space-y-4">
      <div className="font-medium">Resources</div>
      <ResourceList
        resources={currentResources}
        onRemove={handleRemoveResource}
      />
      <AddResourceForm onAdd={handleAddResource} />
      <div className="mt-4 flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onCancel}
          className="text-white"
        >
          Cancel
        </Button>
        <Button
          variant="default"
          size="sm"
          onClick={() => onSave(currentResources)}
        >
          Save
        </Button>
      </div>
    </div>
  );
}
