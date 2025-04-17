'use client';

import { useDeleteLessonResource, useLessonResources } from '@/hooks/resource';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useEffect, useState } from 'react';
import type { Resource, ResourceEditorProps } from '../types';
import { AddResourceForm } from './resource-form';
import { ResourceList } from './resource-list';
import { ensureUniqueIds } from './utils';

export function ResourceEditor({
  resources: initialResources,
  lessonId,
}: ResourceEditorProps) {
  const { data: apiResources, isLoading: isLoadingResources } =
    useLessonResources(lessonId);

  const [currentResources, setCurrentResources] = useState<Resource[]>(
    ensureUniqueIds(initialResources || [])
  );

  useEffect(() => {
    if (apiResources) {
      const formattedResources: Resource[] = apiResources.map((resource) => ({
        ...resource,
        lessonId,
      }));
      setCurrentResources(ensureUniqueIds(formattedResources));
    }
  }, [apiResources, lessonId]);

  const deleteResource = useDeleteLessonResource(lessonId);

  const handleAddResource = (newResource: Resource) => {
    setCurrentResources((prev) => ensureUniqueIds([...prev, newResource]));
  };

  const handleRemoveResource = (id: string) => {
    setCurrentResources((prev) =>
      prev.filter((resource) => resource.id !== id)
    );

    if (!id.startsWith('temp-')) {
      deleteResource.mutate(id, {
        onError: () => {
          if (apiResources) {
            const resourceToRestore = apiResources.find((r) => r.id === id);
            if (resourceToRestore) {
              setCurrentResources((prev) =>
                ensureUniqueIds([...prev, { ...resourceToRestore, lessonId }])
              );
            }
          }
          toast.error('Failed to remove resource');
        },
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="font-medium">Resources</div>
      {isLoadingResources ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="flex animate-pulse items-center justify-between p-2"
            >
              <Skeleton className="h-4 w-1/3 rounded-md" />
              <div className="flex space-x-2">
                <Skeleton className="h-6 w-6 rounded-full" />
                <Skeleton className="h-6 w-6 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <ResourceList
            resources={currentResources}
            onRemove={handleRemoveResource}
          />
          <AddResourceForm onAdd={handleAddResource} lessonId={lessonId} />
        </>
      )}
    </div>
  );
}
