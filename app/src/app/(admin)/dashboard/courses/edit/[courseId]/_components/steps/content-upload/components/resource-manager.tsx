'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { LessonResource } from '@/hooks/course-form/schema';
import { useCourseUploadContext } from '@/providers/course-upload-provider';
import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ResourceDialog } from './resource-dialog';
import { ResourceItem } from './resource-item';

interface ResourceManagerProps {
  lessonId: string;
  initialResources: LessonResource[];
  onResourcesUpdate: (resources: LessonResource[]) => void;
}

export function ResourceManager({
  lessonId,
  initialResources,
  onResourcesUpdate,
}: ResourceManagerProps) {
  const [resources, setResources] =
    useState<LessonResource[]>(initialResources);
  const { getLessonUploads } = useCourseUploadContext();

  // Sync with parent when initialResources change
  useEffect(() => {
    setResources(initialResources || []);
  }, [initialResources]);

  // Get lesson uploads for completion tracking
  const lessonUploads = getLessonUploads(lessonId);

  // Update resources helper
  const updateResources = useCallback(
    (newResources: LessonResource[]) => {
      setResources(newResources);
      onResourcesUpdate(newResources);
    },
    [onResourcesUpdate]
  );

  // Handle upload completion - update resources when uploads complete
  useEffect(() => {
    const completedUploads = lessonUploads.filter(
      (upload) => upload.type === 'resource' && upload.status === 'completed'
    );

    completedUploads.forEach((completedUpload) => {
      if (completedUpload.type === 'resource' && completedUpload.assetId) {
        // Find and update the placeholder resource
        const updatedResources = resources.map((resource) => {
          // Update the resource that matches the upload title and doesn't have an assetId yet
          if (
            resource.type === 'INTERNAL' &&
            resource.title === completedUpload.title &&
            !resource.assetId
          ) {
            return {
              ...resource,
              id: completedUpload.resourceId,
              assetId: completedUpload.assetId,
              asset: completedUpload.assetId
                ? {
                    id: completedUpload.assetId,
                    fileName: completedUpload.file.name,
                    mimeType: completedUpload.file.type,
                    objectKey: '',
                    status: 'READY' as const,
                  }
                : undefined,
            };
          }
          return resource;
        });

        if (JSON.stringify(updatedResources) !== JSON.stringify(resources)) {
          updateResources(updatedResources);
        }
      }
    });
  }, [lessonUploads, resources, updateResources]);

  // Handle adding new resource
  const handleResourceAdd = useCallback(
    (newResource: LessonResource) => {
      const updatedResources = [...resources, newResource];
      updateResources(updatedResources);
    },
    [resources, updateResources]
  );

  // Handle removing resource
  const handleResourceRemove = useCallback(
    (index: number) => {
      const updatedResources = resources.filter((_, i) => i !== index);
      updateResources(updatedResources);
    },
    [resources, updateResources]
  );

  // Handle updating resource
  const handleResourceUpdate = useCallback(
    (index: number, updates: Partial<LessonResource>) => {
      const updatedResources = resources.map((resource, i) =>
        i === index ? { ...resource, ...updates } : resource
      );
      updateResources(updatedResources);
    },
    [resources, updateResources]
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Additional Resources</CardTitle>
            <CardDescription>
              Add supplementary materials and links for this lesson. Files
              upload in the background.
            </CardDescription>
          </div>
          <ResourceDialog
            lessonId={lessonId}
            onResourceAdd={handleResourceAdd}
            trigger={
              <Button
                type="button"
                variant="outline"
                className="flex items-center gap-2"
              >
                <Plus size={16} />
                Add Resource
              </Button>
            }
          />
        </div>
      </CardHeader>

      <CardContent>
        {resources.length > 0 ? (
          <div className="space-y-3">
            {resources.map((resource, index) => (
              <ResourceItem
                key={`resource-${index}`}
                resource={resource}
                index={index}
                onRemove={handleResourceRemove}
                onUpdate={handleResourceUpdate}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 rounded-full bg-muted p-4">
              <Plus size={32} className="text-muted-foreground" />
            </div>
            <h3 className="mb-2 font-medium text-foreground">
              No resources added yet
            </h3>
            <p className="mb-6 max-w-md text-muted-foreground text-sm">
              Enhance your lesson with additional resources like PDFs, links, or
              other materials to help students learn better.
            </p>
            <ResourceDialog
              lessonId={lessonId}
              onResourceAdd={handleResourceAdd}
              trigger={
                <Button
                  type="button"
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Plus size={16} />
                  Add Your First Resource
                </Button>
              }
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
