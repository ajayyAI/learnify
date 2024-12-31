import { useState } from 'react';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { DropResult } from '@hello-pangea/dnd';
import type { Chapter, Module } from '../components/types';

interface UseCurriculumProps {
  courseId: string;
  initialModules: Module[];
  onUpdate: (modules: Module[]) => void;
}

export function useCurriculum({
  courseId,
  initialModules,
  onUpdate,
}: UseCurriculumProps) {
  const [modules, setModules] = useState<Module[]>(initialModules);
  const [openModuleId, setOpenModuleId] = useState<number | null>(null);
  const [editingChapter, setEditingChapter] = useState<{
    moduleId: number;
    chapter?: Chapter;
  } | null>(null);

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const { source, destination, type } = result;

    try {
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
        toast.success('Module reordered successfully');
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
        toast.success('Chapter reordered successfully');
      }
    } catch (error) {
      console.error('Error reordering items:', error);
      toast.error('Failed to reorder items. Please try again.');
    }
  };

  const addModule = () => {
    const newModule: Module = {
      id: Math.random(),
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
        id: Math.random(),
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
  };

  return {
    modules,
    openModuleId,
    editingChapter,
    setOpenModuleId,
    setEditingChapter,
    handleDragEnd,
    addModule,
    updateModule,
    deleteModule,
    handleChapterSubmit,
    deleteChapter,
  };
}
