'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { LessonResource } from '@/hooks/course-form/schema';
import { Plus } from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { ResourceItem } from '../resource-item';

interface ResourceManagerProps {
  lessonId: string;
  initialResources: LessonResource[];
  onResourcesUpdate: (resources: LessonResource[]) => void;
}

export const ResourceManager: React.FC<ResourceManagerProps> = ({
  lessonId,
  initialResources,
  onResourcesUpdate,
}) => {
  const [resources, setResources] =
    useState<LessonResource[]>(initialResources);

  // Sync with parent when initialResources change
  useEffect(() => {
    setResources(initialResources);
  }, [initialResources]);

  const handleResourcesUpdate = useCallback(
    (updatedResources: LessonResource[]) => {
      setResources(updatedResources);
      onResourcesUpdate(updatedResources);
    },
    [onResourcesUpdate]
  );

  const addResource = useCallback(() => {
    const newResource: LessonResource = {
      type: 'EXTERNAL',
      title: '',
      externalUrl: '',
    };
    handleResourcesUpdate([...resources, newResource]);
  }, [resources, handleResourcesUpdate]);

  const updateResource = useCallback(
    (index: number, updatedResource: Partial<LessonResource>) => {
      const updatedResources = resources.map((resource, i) =>
        i === index ? { ...resource, ...updatedResource } : resource
      );
      handleResourcesUpdate(updatedResources);
    },
    [resources, handleResourcesUpdate]
  );

  const removeResource = useCallback(
    (index: number) => {
      const updatedResources = resources.filter((_, i) => i !== index);
      handleResourcesUpdate(updatedResources);
    },
    [resources, handleResourcesUpdate]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Additional Resources</CardTitle>
        <CardDescription>
          Add supplementary materials and links for this lesson
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {resources.map((resource, index) => (
          <ResourceItem
            key={index}
            lessonId={lessonId}
            resource={resource}
            onChange={(updated) => updateResource(index, updated)}
            onRemove={() => removeResource(index)}
          />
        ))}

        {resources.length > 0 && <Separator />}

        <Button
          type="button"
          variant="outline"
          onClick={addResource}
          className="h-12 w-full border-2 border-dashed hover:border-primary hover:bg-muted/25"
        >
          <Plus size={16} className="mr-2" />
          Add Resource
        </Button>
      </CardContent>
    </Card>
  );
};
