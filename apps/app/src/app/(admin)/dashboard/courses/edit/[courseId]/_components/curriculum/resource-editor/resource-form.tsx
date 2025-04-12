'use client';

import {
  useCreateExternalResource,
  useCreateInternalResource,
} from '@/hooks/resource';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import { Progress } from '@learnify/design-system/components/ui/progress';
import { toast } from '@learnify/design-system/components/ui/sonner';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@learnify/design-system/components/ui/tabs';
import { Loader2, Plus, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import type * as React from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import type { Resource, ResourceType } from '../types';
import {
  ACCEPTED_FILE_TYPES,
  MAX_FILE_SIZE,
  externalResourceSchema,
  internalResourceSchema,
} from './schema';

type ExternalResourceFormValues = z.infer<typeof externalResourceSchema>;
type InternalResourceFormValues = z.infer<typeof internalResourceSchema>;

interface AddResourceFormProps {
  onAdd: (newResource: Resource) => void;
  lessonId: string;
}

export function AddResourceForm({ onAdd, lessonId }: AddResourceFormProps) {
  const [activeTab, setActiveTab] = useState<ResourceType>('EXTERNAL');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const createExternalResource = useCreateExternalResource(lessonId);
  const {
    mutateAsync: createInternalResource,
    uploadState,
    resetUpload,
  } = useCreateInternalResource(lessonId);

  const externalForm = useForm<ExternalResourceFormValues>({
    resolver: zodResolver(externalResourceSchema),
    defaultValues: {
      resourceTitle: '',
      externalUrl: '',
    },
  });

  const internalForm = useForm<InternalResourceFormValues>({
    resolver: zodResolver(internalResourceSchema),
    defaultValues: {
      resourceTitle: '',
    },
  });

  useEffect(() => {
    setFileError(null);
    setFile(null);
    resetUpload();

    if (activeTab === 'EXTERNAL') {
      externalForm.reset();
    } else {
      internalForm.reset();
    }
  }, [activeTab, externalForm, internalForm, resetUpload]);

  const handleAddExternalResource = async (
    data: ExternalResourceFormValues
  ) => {
    try {
      const result = await createExternalResource.mutateAsync({
        resourceTitle: data.resourceTitle,
        externalUrl: data.externalUrl,
      });

      const resource: Resource = {
        id: result.id,
        lessonId,
        resourceTitle: result.title,
        resourceType: 'EXTERNAL' as const,
        externalUrl: result.externalUrl,
        type: 'DOCUMENT',
      };

      onAdd(resource);
      externalForm.reset();
    } catch (_error) {
      toast.error('Failed to add external resource:');
    }
  };

  const handleAddInternalResource = async (
    data: InternalResourceFormValues
  ) => {
    if (!file) {
      setFileError('Please select a file');
      return;
    }

    if (!ACCEPTED_FILE_TYPES.includes(file.type)) {
      setFileError(`File type ${file.type} is not supported`);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFileError(
        `File size must be less than ${MAX_FILE_SIZE / (1024 * 1024)}MB`
      );
      return;
    }

    try {
      const result = await createInternalResource({
        resourceTitle: data.resourceTitle,
        file,
      });

      const resource: Resource = {
        id: result.id,
        lessonId,
        resourceTitle: result.title,
        resourceType: 'INTERNAL' as const,
        fileName: result.fileName,
        mimeType: result.mimeType,
        fileSizeBytes: result.fileSizeBytes,
        type: 'DOCUMENT',
      };

      onAdd(resource);
      internalForm.reset();
      setFile(null);
      resetUpload();
    } catch (_error) {
      setFileError('Failed to upload file. Please try again.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    setFileError(null);
    resetUpload();

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!ACCEPTED_FILE_TYPES.includes(selectedFile.type)) {
      setFileError(`File type ${selectedFile.type} is not supported`);
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setFileError(
        `File size must be less than ${MAX_FILE_SIZE / (1024 * 1024)}MB`
      );
      return;
    }

    setFile(selectedFile);
  };

  const isUploading = uploadState.isUploading;
  const uploadProgress = uploadState.progress;

  return (
    <Tabs
      defaultValue="EXTERNAL"
      value={activeTab}
      onValueChange={(value) => setActiveTab(value as ResourceType)}
    >
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="EXTERNAL">External URL</TabsTrigger>
        <TabsTrigger value="INTERNAL">Downloadable File</TabsTrigger>
      </TabsList>

      <TabsContent value="EXTERNAL" className="mt-4 space-y-4">
        <Form {...externalForm}>
          <form
            onSubmit={externalForm.handleSubmit(handleAddExternalResource)}
            className="space-y-4"
          >
            <FormField
              control={externalForm.control}
              name="resourceTitle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resource Title</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Enter resource title"
                      onKeyDown={(e) => e.stopPropagation()}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={externalForm.control}
              name="externalUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>External URL</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="https://example.com/resource"
                      onKeyDown={(e) => e.stopPropagation()}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="text-white"
              disabled={
                createExternalResource.isPending ||
                externalForm.formState.isSubmitting
              }
            >
              {createExternalResource.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Adding...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" /> Add Resource
                </>
              )}
            </Button>
          </form>
        </Form>
      </TabsContent>

      <TabsContent value="INTERNAL" className="mt-4 space-y-4">
        <Form {...internalForm}>
          <form
            onSubmit={internalForm.handleSubmit(handleAddInternalResource)}
            className="space-y-4"
          >
            <FormField
              control={internalForm.control}
              name="resourceTitle"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resource Title</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Enter resource title"
                      disabled={isUploading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <FormLabel htmlFor="resource-file">Upload File</FormLabel>
              <Input
                id="resource-file"
                type="file"
                onChange={handleFileChange}
                accept={ACCEPTED_FILE_TYPES.join(',')}
                disabled={isUploading}
              />
              {fileError && (
                <p className="text-destructive text-sm">{fileError}</p>
              )}
              {file && !fileError && (
                <p className="mt-1 text-muted-foreground text-sm">
                  Selected file: {file.name} ({(file.size / 1024).toFixed(2)}{' '}
                  KB)
                </p>
              )}
              {isUploading && (
                <div className="mt-4 space-y-2">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-medium text-sm">Uploading...</span>
                    <span className="font-medium text-sm">
                      {uploadProgress}%
                    </span>
                  </div>
                  <Progress value={uploadProgress} className="h-2" />
                </div>
              )}
              <p className="text-muted-foreground text-xs">
                Max file size: 3GB. Supported formats include documents, images,
                audio, video, and archives.
              </p>
            </div>

            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="text-white"
              disabled={isUploading || internalForm.formState.isSubmitting}
            >
              {isUploading ? (
                <>
                  <Upload className="mr-2 h-4 w-4" /> Uploading (
                  {uploadProgress}%)
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" /> Add Resource
                </>
              )}
            </Button>
          </form>
        </Form>
      </TabsContent>
    </Tabs>
  );
}
