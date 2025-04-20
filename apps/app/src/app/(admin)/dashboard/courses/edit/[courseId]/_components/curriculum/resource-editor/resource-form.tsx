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
import { ResourceType } from '@learnify/types';
import { Loader2, Plus, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import type * as React from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import type { Resource } from '../types';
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
  const [activeTab, setActiveTab] = useState<ResourceType>(
    ResourceType.EXTERNAL
  );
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

    if (activeTab === ResourceType.EXTERNAL) {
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

      // Convert the returned resource to our UI resource format
      const resource: Resource = {
        ...result,
        lessonId,
        resourceTitle: result.title,
      };

      onAdd(resource);
      externalForm.reset();
    } catch (error) {
      toast.error('Failed to add external resource', {
        description:
          error instanceof Error ? error.message : 'Please try again',
      });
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
        `File size must be less than ${(MAX_FILE_SIZE / (1024 * 1024)).toFixed(0)}MB`
      );
      return;
    }

    try {
      const result = await createInternalResource({
        resourceTitle: data.resourceTitle,
        file,
      });

      // Convert the returned resource to our UI resource format
      const resource: Resource = {
        ...result,
        lessonId,
        resourceTitle: result.title,
      };

      onAdd(resource);
      internalForm.reset();
      setFile(null);
      resetUpload();
    } catch (error) {
      setFileError('Failed to upload file. Please try again.');
      toast.error('Resource upload failed', {
        description:
          error instanceof Error ? error.message : 'Please try again',
      });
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
        `File size must be less than ${(MAX_FILE_SIZE / (1024 * 1024)).toFixed(0)}MB`
      );
      return;
    }

    setFile(selectedFile);
  };

  const isUploading = uploadState.isUploading;
  const uploadProgress = uploadState.progress;

  return (
    <div className="rounded-md border bg-card p-4 shadow-sm">
      <h3 className="mb-4 font-medium">Add New Resource</h3>

      <Tabs
        defaultValue={ResourceType.EXTERNAL}
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as ResourceType)}
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value={ResourceType.EXTERNAL}>External URL</TabsTrigger>
          <TabsTrigger value={ResourceType.INTERNAL}>
            Downloadable File
          </TabsTrigger>
        </TabsList>

        <TabsContent value={ResourceType.EXTERNAL} className="mt-4 space-y-4">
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
                        autoComplete="off"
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
                        autoComplete="url"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={
                    createExternalResource.isPending ||
                    externalForm.formState.isSubmitting
                  }
                >
                  {createExternalResource.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />{' '}
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 h-4 w-4" /> Add Resource
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </TabsContent>

        <TabsContent value={ResourceType.INTERNAL} className="mt-4 space-y-4">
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
                        autoComplete="off"
                        onKeyDown={(e) => e.stopPropagation()}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <FormLabel htmlFor="resource-file">Upload File</FormLabel>
                <div className="flex items-center gap-2">
                  <Input
                    id="resource-file"
                    type="file"
                    onChange={handleFileChange}
                    accept={ACCEPTED_FILE_TYPES.join(',')}
                    disabled={isUploading}
                    className="flex-1"
                  />
                </div>

                {fileError && (
                  <p className="text-destructive text-sm">{fileError}</p>
                )}

                {file && !fileError && (
                  <div className="rounded-md bg-muted p-2">
                    <p className="font-medium text-sm">{file.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {file.type} • {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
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
                  Max file size: {(MAX_FILE_SIZE / (1024 * 1024)).toFixed(0)}MB.
                  Supported formats include documents, images, audio, video, and
                  archives.
                </p>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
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
              </div>
            </form>
          </Form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
