'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { ModuleForm } from './module-form';
import { ModuleCard } from './module-card';
import { ChapterForm } from './chapter-form';
import type { Chapter, Module } from '../types';

interface CurriculumManagerProps {
  courseId: string;
  initialModules: Module[];
  onUpdate: (modules: Module[]) => void;
}

export function CurriculumManager({
  courseId,
  initialModules,
  onUpdate,
}: CurriculumManagerProps) {
  const [modules, setModules] = useState<Module[]>(initialModules);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [editingChapter, setEditingChapter] = useState<{
    moduleId: number;
    chapter?: Chapter;
  } | null>(null);

  const handleModuleSubmit = (data: { title: string; description?: string }) => {
    try {
      if (editingModule) {
        // Editing existing module
        const updatedModules = modules.map((m) =>
          m.id === editingModule.id
            ? { ...m, title: data.title, description: data.description }
            : m
        );
        setModules(updatedModules);
        onUpdate(updatedModules);
      } else {
        // Creating new module
        const newModule: Module = {
          id: Date.now(),
          title: data.title,
          description: data.description,
          courseId,
          order: modules.length + 1,
          chapters: [],
        };
        const updatedModules = [...modules, newModule];
        setModules(updatedModules);
        onUpdate(updatedModules);
      }
      setEditingModule(null);
    } catch (error) {
      console.error('Error handling module submission:', error);
    }
  };

  const handleChapterSubmit = (
    moduleId: number,
    data: { title: string; description?: string; isPreview: boolean }
  ) => {
    try {
      const moduleIndex = modules.findIndex((m) => m.id === moduleId);
      if (moduleIndex === -1) {
        console.error('Module not found:', moduleId);
        return;
      }

      const module = modules[moduleIndex];
      let updatedChapters: Chapter[];

      if (editingChapter?.chapter) {
        // Editing existing chapter
        updatedChapters = module.chapters.map((ch) =>
          ch.id === editingChapter.chapter?.id
            ? { 
              ...ch, 
              title: data.title, 
              description: data.description, 
              isPreview: data.isPreview 
            }
            : ch
        );
      } else {
        // Creating new chapter
        const newChapter: Chapter = {
          id: Date.now(),
          moduleId,
          order: module.chapters.length + 1,
          title: data.title,
          description: data.description,
          isPreview: data.isPreview,
        };
        updatedChapters = [...module.chapters, newChapter];
      }

      const updatedModules = modules.map((m, i) =>
        i === moduleIndex ? { ...m, chapters: updatedChapters } : m
      );

      setModules(updatedModules);
      onUpdate(updatedModules);
      setEditingChapter(null);
    } catch (error) {
      console.error('Error handling chapter submission:', error);
    }
  };

  const handleModuleDelete = (moduleId: number) => {
    const updatedModules = modules
      .filter((m) => m.id !== moduleId)
      .map((m, index) => ({ ...m, order: index + 1 }));
    setModules(updatedModules);
    onUpdate(updatedModules);
  };

  const handleChapterDelete = (moduleId: number, chapterId: number) => {
    const updatedModules = modules.map((m) =>
      m.id === moduleId
        ? {
            ...m,
            chapters: m.chapters
              .filter((ch) => ch.id !== chapterId)
              .map((ch, index) => ({ ...ch, order: index + 1 })),
          }
        : m
    );
    setModules(updatedModules);
    onUpdate(updatedModules);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-lg">Course Curriculum</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setEditingModule({ 
            id: 0, // Temporary ID, will be set on submit
            title: '',
            courseId,
            order: modules.length + 1,
            chapters: [],
            description: ''
          })}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Module
        </Button>
      </div>

      <div className="relative space-y-4">
        {modules.map((module) => (
          <Card key={module.id} className="p-4">
            <div className="space-y-4">
              <ModuleCard
                module={module}
                onEdit={() => setEditingModule(module)}
                onDelete={() => handleModuleDelete(module.id)}
                onAddChapter={() =>
                  setEditingChapter({ moduleId: module.id })
                }
                onEditChapter={(chapter) =>
                  setEditingChapter({ moduleId: module.id, chapter })
                }
                onDeleteChapter={(chapterId) =>
                  handleChapterDelete(module.id, chapterId)
                }
              />
            </div>
          </Card>
        ))}

        {(editingModule || editingChapter) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80">
            <Card className="mx-auto w-full max-w-lg p-6">
              {editingModule ? (
                <ModuleForm
                  module={editingModule.id !== 0 ? editingModule : undefined}
                  onSubmit={handleModuleSubmit}
                  onCancel={() => setEditingModule(null)}
                />
              ) : editingChapter && (
                <ChapterForm
                  moduleId={String(editingChapter.moduleId)}
                  onSubmit={(data) =>
                    handleChapterSubmit(editingChapter.moduleId, data)
                  }
                  onCancel={() => setEditingChapter(null)}
                  initialData={editingChapter.chapter}
                />
              )}
            </Card>
          </div>
        )}
      </div>

      {modules.length === 0 && !editingModule && (
        <Card className="flex flex-col items-center justify-center p-8">
          <p className="text-center text-muted-foreground">
            No modules added yet. Click the "Add Module" button to get started.
          </p>
        </Card>
      )}
    </div>
  );
}
