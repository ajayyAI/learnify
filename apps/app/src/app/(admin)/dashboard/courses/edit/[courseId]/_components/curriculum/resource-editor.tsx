'use client';

import type React from 'react';

import { Button } from '@learnify/design-system/components/ui/button';
import { Input } from '@learnify/design-system/components/ui/input';
import { Label } from '@learnify/design-system/components/ui/label';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@learnify/design-system/components/ui/tabs';
import { File, Link, Plus, X } from 'lucide-react';
import { useState } from 'react';
import type { Resource, ResourceType } from './types';

interface ResourceEditorProps {
  resources: Resource[];
  onSave: (resources: Resource[]) => void;
  onCancel: () => void;
}

export function ResourceEditor({
  resources,
  onSave,
  onCancel,
}: ResourceEditorProps) {
  const [currentResources, setCurrentResources] =
    useState<Resource[]>(resources);
  const [activeTab, setActiveTab] = useState<ResourceType>('url');
  const [newResourceName, setNewResourceName] = useState('');
  const [newResourceUrl, setNewResourceUrl] = useState('');
  const [newResourceFile, setNewResourceFile] = useState<File | null>(null);

  const handleAddResource = () => {
    if (activeTab === 'url' && newResourceName && newResourceUrl) {
      const newResource: Resource = {
        id: `resource-${Date.now()}`,
        name: newResourceName,
        type: 'url',
        url: newResourceUrl,
      };
      setCurrentResources([...currentResources, newResource]);
      setNewResourceName('');
      setNewResourceUrl('');
    } else if (activeTab === 'file' && newResourceName && newResourceFile) {
      // In a real app, you would upload the file to a server here
      // For this example, we'll just create a fake URL
      const fakeFileUrl = URL.createObjectURL(newResourceFile);
      const newResource: Resource = {
        id: `resource-${Date.now()}`,
        name: newResourceName,
        type: 'file',
        fileUrl: fakeFileUrl,
        fileName: newResourceFile.name,
      };
      setCurrentResources([...currentResources, newResource]);
      setNewResourceName('');
      setNewResourceFile(null);
    }
  };

  const handleRemoveResource = (id: string) => {
    setCurrentResources(
      currentResources.filter((resource) => resource.id !== id)
    );
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setNewResourceFile(e.target.files[0]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="font-medium">Resources</div>

      {currentResources.length > 0 && (
        <div className="mb-4 space-y-2">
          {currentResources.map((resource) => (
            <div
              key={resource.id}
              className="flex items-center justify-between rounded-md border bg-background p-2"
            >
              <div className="flex items-center gap-2">
                {resource.type === 'url' ? (
                  <Link className="h-4 w-4" />
                ) : (
                  <File className="h-4 w-4" />
                )}
                <span>{resource.name}</span>
                {resource.type === 'url' && (
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="max-w-[200px] truncate text-muted-foreground text-sm"
                  >
                    {resource.url}
                  </a>
                )}
                {resource.type === 'file' && (
                  <span className="text-muted-foreground text-sm">
                    {resource.fileName}
                  </span>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleRemoveResource(resource.id)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Tabs
        defaultValue="url"
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as ResourceType)}
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="url">External URL</TabsTrigger>
          <TabsTrigger value="file">Downloadable File</TabsTrigger>
        </TabsList>

        <TabsContent value="url" className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="resource-name">Resource Name</Label>
            <Input
              id="resource-name"
              value={newResourceName}
              onChange={(e) => setNewResourceName(e.target.value)}
              placeholder="Enter resource name"
              onKeyDown={(e) => e.stopPropagation()}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="resource-url">Resource URL</Label>
            <Input
              id="resource-url"
              value={newResourceUrl}
              onChange={(e) => setNewResourceUrl(e.target.value)}
              placeholder="https://example.com/resource"
              onKeyDown={(e) => e.stopPropagation()}
            />
          </div>
        </TabsContent>

        <TabsContent value="file" className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="resource-file-name">Resource Name</Label>
            <Input
              id="resource-file-name"
              value={newResourceName}
              onChange={(e) => setNewResourceName(e.target.value)}
              placeholder="Enter resource name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="resource-file">Upload File</Label>
            <Input id="resource-file" type="file" onChange={handleFileChange} />
            {newResourceFile && (
              <p className="mt-1 text-muted-foreground text-sm">
                Selected file: {newResourceFile.name}
              </p>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Button
        variant="outline"
        size="sm"
        onClick={handleAddResource}
        disabled={
          (activeTab === 'url' && (!newResourceName || !newResourceUrl)) ||
          (activeTab === 'file' && (!newResourceName || !newResourceFile))
        }
        className="text-white"
      >
        <Plus className="mr-2 h-4 w-4" />
        Add Resource
      </Button>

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
