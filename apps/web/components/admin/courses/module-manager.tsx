'use client';

import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from '@hello-pangea/dnd';
import { DragHandleDots2Icon } from '@radix-ui/react-icons';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@learnify/design-system/components/ui/alert-dialog';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@learnify/design-system/components/ui/collapsible';
import { Input } from '@learnify/design-system/components/ui/input';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import {
  ChevronDown,
  ChevronRight,
  Pencil,
  PlusCircle,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { ChapterForm } from './chapter-form';
import type { Chapter, Module } from './types';

interface ModuleManagerProps {
  courseId: string;
  initialModules: Module[];
  onUpdate: (modules: Module[]) => void;
}

export function ModuleManager({
  courseId,
  initialModules,
  onUpdate,
}: ModuleManagerProps) {
  const [modules, setModules] = useState<Module[]>(initialModules);
  const [editingChapter, setEditingChapter] = useState<{
    moduleId: number;
    chapter?: Chapter;
  } | null>(null);
  const [openModuleId, setOpenModuleId] = useState<number | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: 'module' | 'chapter';
    moduleId: number;
    chapterId?: number;
  } | null>(null);

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const { source, destination, type } = result;

    if (type === 'module') {
      const items = Array.from(modules);
      const [reorderedItem] = items.splice(source.index, 1);
      items.splice(destination.index, 0, reorderedItem);

      const updatedItems = items.map((item, index) => ({
        ...item,
        order: index,
      }));

      setModules(updatedItems);
      onUpdate(updatedItems);
    } else if (type === 'chapter') {
      const moduleId = Number.parseInt(result.draggableId.split('-')[0]);
      const moduleIndex = modules.findIndex((m) => m.id === moduleId);

      if (moduleIndex === -1) return;

      const newModules = [...modules];
      const chapters = [...newModules[moduleIndex].chapters];
      const [movedChapter] = chapters.splice(source.index, 1);
      chapters.splice(destination.index, 0, movedChapter);

      const updatedChapters = chapters.map((chapter, index) => ({
        ...chapter,
        order: index,
      }));

      newModules[moduleIndex] = {
        ...newModules[moduleIndex],
        chapters: updatedChapters,
      };

      setModules(newModules);
      onUpdate(newModules);
    }
  };

  const addModule = () => {
    const newModule: Module = {
      id: Math.random(), // Temporary ID, will be replaced by server
      title: 'New Module',
      description: '',
      courseId,
      order: modules.length,
      chapters: [],
    };

    const updatedModules = [...modules, newModule];
    setModules(updatedModules);
    onUpdate(updatedModules);
    setOpenModuleId(newModule.id);
  };

  const updateModule = (moduleId: number, data: Partial<Module>) => {
    const updatedModules = modules.map((module) =>
      module.id === moduleId ? { ...module, ...data } : module
    );
    setModules(updatedModules);
    onUpdate(updatedModules);
  };

  const deleteModule = (moduleId: number) => {
    const updatedModules = modules
      .filter((module) => module.id !== moduleId)
      .map((module, index) => ({ ...module, order: index }));
    setModules(updatedModules);
    onUpdate(updatedModules);
    setDeleteConfirm(null);
  };

  const handleChapterSubmit = (moduleId: number, data: Partial<Chapter>) => {
    const moduleIndex = modules.findIndex((m) => m.id === moduleId);
    if (moduleIndex === -1) return;

    const updatedModules = [...modules];
    const module = { ...updatedModules[moduleIndex] };

    if (editingChapter?.chapter) {
      // Update existing chapter
      const chapterIndex = module.chapters.findIndex(
        (c) => c.id === editingChapter.chapter?.id
      );
      if (chapterIndex !== -1) {
        module.chapters[chapterIndex] = {
          ...module.chapters[chapterIndex],
          ...data,
        };
      }
    } else {
      // Add new chapter
      const newChapter: Chapter = {
        id: Math.random(), // Temporary ID, will be replaced by server
        title: data.title || '',
        description: data.description || '',
        moduleId,
        order: module.chapters.length,
        isPreview: data.isPreview || false,
      };
      module.chapters.push(newChapter);
    }

    updatedModules[moduleIndex] = module;
    setModules(updatedModules);
    onUpdate(updatedModules);
    setEditingChapter(null);
  };

  const deleteChapter = (moduleId: number, chapterId: number) => {
    const moduleIndex = modules.findIndex((m) => m.id === moduleId);
    if (moduleIndex === -1) return;

    const updatedModules = [...modules];
    const module = { ...updatedModules[moduleIndex] };
    module.chapters = module.chapters
      .filter((chapter) => chapter.id !== chapterId)
      .map((chapter, index) => ({ ...chapter, order: index }));

    updatedModules[moduleIndex] = module;
    setModules(updatedModules);
    onUpdate(updatedModules);
    setDeleteConfirm(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-lg">Course Modules</h2>
        <Button onClick={addModule}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Module
        </Button>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
        <Droppable droppableId="modules" type="module">
          {(provided) => (
            <div {...provided.droppableProps} ref={provided.innerRef}>
              {modules.map((module, index) => (
                <Draggable
                  key={module.id}
                  draggableId={module.id.toString()}
                  index={index}
                >
                  {(provided) => (
                    <Card
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      className="mb-4"
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div
                            {...provided.dragHandleProps}
                            className="mt-2 cursor-move"
                          >
                            <DragHandleDots2Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 space-y-4">
                            <Collapsible
                              open={openModuleId === module.id}
                              onOpenChange={(open) =>
                                setOpenModuleId(open ? module.id : null)
                              }
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <CollapsibleTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      {openModuleId === module.id ? (
                                        <ChevronDown className="h-4 w-4" />
                                      ) : (
                                        <ChevronRight className="h-4 w-4" />
                                      )}
                                    </Button>
                                  </CollapsibleTrigger>
                                  <Input
                                    value={module.title}
                                    onChange={(e) =>
                                      updateModule(module.id, {
                                        title: e.target.value,
                                      })
                                    }
                                    placeholder="Module Title"
                                    className="max-w-md"
                                  />
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      setDeleteConfirm({
                                        type: 'module',
                                        moduleId: module.id,
                                      })
                                    }
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>

                              <CollapsibleContent className="space-y-4 pt-4">
                                <Textarea
                                  value={module.description}
                                  onChange={(e) =>
                                    updateModule(module.id, {
                                      description: e.target.value,
                                    })
                                  }
                                  placeholder="Module Description"
                                />

                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <h3 className="font-medium text-sm">
                                      Chapters
                                    </h3>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() =>
                                        setEditingChapter({
                                          moduleId: module.id,
                                        })
                                      }
                                    >
                                      <PlusCircle className="mr-2 h-4 w-4" />
                                      Add Chapter
                                    </Button>
                                  </div>

                                  {editingChapter?.moduleId === module.id && (
                                    <ChapterForm
                                      moduleId={module.id}
                                      onSubmit={(data) =>
                                        handleChapterSubmit(module.id, data)
                                      }
                                      onCancel={() => setEditingChapter(null)}
                                      initialData={editingChapter.chapter}
                                    />
                                  )}

                                  <Droppable
                                    droppableId={`chapter-list-${module.id}`}
                                    type="chapter"
                                  >
                                    {(provided) => (
                                      <div
                                        {...provided.droppableProps}
                                        ref={provided.innerRef}
                                        className="space-y-2"
                                      >
                                        {module.chapters.map((chapter, index) => (
                                          <Draggable
                                            key={chapter.id}
                                            draggableId={`${module.id}-${chapter.id}`}
                                            index={index}
                                          >
                                            {(provided) => (
                                              <div
                                                ref={provided.innerRef}
                                                {...provided.draggableProps}
                                                {...provided.dragHandleProps}
                                                className="flex items-center justify-between rounded-md border p-2"
                                              >
                                                <div className="flex items-center gap-2">
                                                  <DragHandleDots2Icon className="h-4 w-4" />
                                                  <span>{chapter.title}</span>
                                                  {chapter.isPreview && (
                                                    <span className="rounded-full bg-primary/20 px-2 py-1 text-primary text-xs">
                                                      Preview
                                                    </span>
                                                  )}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                  <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                      setEditingChapter({
                                                        moduleId: module.id,
                                                        chapter,
                                                      })
                                                    }
                                                  >
                                                    <Pencil className="h-4 w-4" />
                                                  </Button>
                                                  <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                      setDeleteConfirm({
                                                        type: 'chapter',
                                                        moduleId: module.id,
                                                        chapterId: chapter.id,
                                                      })
                                                    }
                                                  >
                                                    <Trash2 className="h-4 w-4" />
                                                  </Button>
                                                </div>
                                              </div>
                                            )}
                                          </Draggable>
                                        ))}
                                        {provided.placeholder}
                                      </div>
                                    )}
                                  </Droppable>
                                </div>
                              </CollapsibleContent>
                            </Collapsible>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      <AlertDialog
        open={deleteConfirm !== null}
        onOpenChange={() => setDeleteConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleteConfirm?.type === 'module' ? 'Module' : 'Chapter'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this{' '}
              {deleteConfirm?.type === 'module' ? 'module' : 'chapter'}? This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteConfirm?.type === 'module') {
                  deleteModule(deleteConfirm.moduleId);
                } else if (
                  deleteConfirm?.type === 'chapter' &&
                  deleteConfirm.chapterId
                ) {
                  deleteChapter(deleteConfirm.moduleId, deleteConfirm.chapterId);
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
