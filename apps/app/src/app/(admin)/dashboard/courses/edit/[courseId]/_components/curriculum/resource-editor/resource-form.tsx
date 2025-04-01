'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Input } from '@learnify/design-system/components/ui/input';
import { Label } from '@learnify/design-system/components/ui/label';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@learnify/design-system/components/ui/tabs';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import type * as React from 'react';
import type { Resource, ResourceType } from '../types';

interface AddResourceFormProps {
  onAdd: (newResource: Resource) => void;
}

export function AddResourceForm({ onAdd }: AddResourceFormProps) {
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
      onAdd(newResource);
      setNewResourceName('');
      setNewResourceUrl('');
    } else if (activeTab === 'file' && newResourceName && newResourceFile) {
      const fakeFileUrl = URL.createObjectURL(newResourceFile);
      const newResource: Resource = {
        id: `resource-${Date.now()}`,
        name: newResourceName,
        type: 'file',
        fileUrl: fakeFileUrl,
        fileName: newResourceFile.name,
      };
      onAdd(newResource);
      setNewResourceName('');
      setNewResourceFile(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setNewResourceFile(e.target.files[0]);
  };

  return (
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
        <Plus className="mr-2 h-4 w-4" /> Add Resource
      </Button>
    </Tabs>
  );
}
