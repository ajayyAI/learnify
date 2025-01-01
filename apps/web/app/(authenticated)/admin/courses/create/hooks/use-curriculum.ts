'use client';

import type { DropResult } from '@hello-pangea/dnd';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useCallback, useState } from 'react';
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

  const handleModuleAdd = useCallback(
    (data: { title: string; description?: string }) => {
      try {
        setModules((currentModules) => {
          const newModule: Module = {
            id: Date.now(),
            title: data.title,
            description: data.description,
            courseId,
            order: currentModules.length + 1,
            chapters: [],
          };
          const updatedModules = [...currentModules, newModule];
          onUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Module added successfully');
      } catch (error) {
        console.error('Error adding module:', error);
        toast.error('Failed to add module');
      }
    },
    [courseId, onUpdate]
  );

  const handleModuleEdit = useCallback(
    (moduleId: number, data: { title: string; description?: string }) => {
      try {
        setModules((currentModules) => {
          const updatedModules = currentModules.map((m) =>
            m.id === moduleId
              ? { ...m, title: data.title, description: data.description }
              : m
          );
          onUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Module updated successfully');
      } catch (error) {
        console.error('Error updating module:', error);
        toast.error('Failed to update module');
      }
    },
    [onUpdate]
  );

  const handleModuleDelete = useCallback(
    (moduleId: number) => {
      try {
        setModules((currentModules) => {
          const updatedModules = currentModules
            .filter((m) => m.id !== moduleId)
            .map((m, index) => ({ ...m, order: index + 1 }));
          onUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Module deleted successfully');
      } catch (error) {
        console.error('Error deleting module:', error);
        toast.error('Failed to delete module');
      }
    },
    [onUpdate]
  );

  const handleChapterAdd = useCallback(
    (
      moduleId: number,
      data: { title: string; description?: string; isPreview: boolean }
    ) => {
      try {
        setModules((currentModules) => {
          const moduleIndex = currentModules.findIndex(
            (m) => m.id === moduleId
          );
          if (moduleIndex === -1) {
            throw new Error('Module not found');
          }

          const newChapter: Chapter = {
            id: Date.now(),
            moduleId,
            order: currentModules[moduleIndex].chapters.length + 1,
            title: data.title,
            description: data.description,
            isPreview: data.isPreview,
          };

          const updatedModules = currentModules.map((m, i) =>
            i === moduleIndex
              ? { ...m, chapters: [...m.chapters, newChapter] }
              : m
          );
          onUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Chapter added successfully');
      } catch (error) {
        console.error('Error adding chapter:', error);
        toast.error('Failed to add chapter');
      }
    },
    [onUpdate]
  );

  const handleChapterEdit = useCallback(
    (
      moduleId: number,
      chapterId: number,
      data: { title: string; description?: string; isPreview: boolean }
    ) => {
      try {
        setModules((currentModules) => {
          const updatedModules = currentModules.map((m) =>
            m.id === moduleId
              ? {
                  ...m,
                  chapters: m.chapters.map((ch) =>
                    ch.id === chapterId ? { ...ch, ...data } : ch
                  ),
                }
              : m
          );
          onUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Chapter updated successfully');
      } catch (error) {
        console.error('Error updating chapter:', error);
        toast.error('Failed to update chapter');
      }
    },
    [onUpdate]
  );

  const handleChapterDelete = useCallback(
    (moduleId: number, chapterId: number) => {
      try {
        setModules((currentModules) => {
          const updatedModules = currentModules.map((m) =>
            m.id === moduleId
              ? {
                  ...m,
                  chapters: m.chapters
                    .filter((ch) => ch.id !== chapterId)
                    .map((ch, index) => ({ ...ch, order: index + 1 })),
                }
              : m
          );
          onUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Chapter deleted successfully');
      } catch (error) {
        console.error('Error deleting chapter:', error);
        toast.error('Failed to delete chapter');
      }
    },
    [onUpdate]
  );

  const handleDragEnd = useCallback(
    (result: DropResult) => {
      if (!result.destination) return;

      const { source, destination, type } = result;

      try {
        setModules((currentModules) => {
          const updatedModules = [...currentModules];

          if (type === 'module') {
            const [movedModule] = updatedModules.splice(source.index, 1);
            updatedModules.splice(destination.index, 0, movedModule);

            // Update module orders
            const reorderedModules = updatedModules.map((m, index) => ({
              ...m,
              order: index + 1,
            }));

            onUpdate(reorderedModules);
            return reorderedModules;
          }

          if (type === 'chapter') {
            const sourceModuleIndex = Number.parseInt(
              source.droppableId.replace('module-', '')
            );
            const destModuleIndex = Number.parseInt(
              destination.droppableId.replace('module-', '')
            );

            // Create a new array to avoid mutation
            const newModules = updatedModules.map((module) => ({
              ...module,
              chapters: [...module.chapters],
            }));

            const sourceModule = newModules[sourceModuleIndex];
            const destModule = newModules[destModuleIndex];

            // Remove chapter from source
            const [movedChapter] = sourceModule.chapters.splice(
              source.index,
              1
            );

            // Update chapter's moduleId if moving between modules
            const updatedChapter = {
              ...movedChapter,
              moduleId: destModule.id,
            };

            // Add chapter to destination
            destModule.chapters.splice(destination.index, 0, updatedChapter);

            // Update chapter orders for both source and destination modules
            sourceModule.chapters = sourceModule.chapters.map((ch, index) => ({
              ...ch,
              order: index + 1,
            }));

            destModule.chapters = destModule.chapters.map((ch, index) => ({
              ...ch,
              order: index + 1,
            }));

            onUpdate(newModules);
            return newModules;
          }

          return currentModules;
        });
        toast.success('Order updated successfully');
      } catch (error) {
        console.error('Error updating order:', error);
        toast.error('Failed to update order');
      }
    },
    [onUpdate]
  );

  return {
    modules,
    handleModuleAdd,
    handleModuleEdit,
    handleModuleDelete,
    handleChapterAdd,
    handleChapterEdit,
    handleChapterDelete,
    handleDragEnd,
  };
}
