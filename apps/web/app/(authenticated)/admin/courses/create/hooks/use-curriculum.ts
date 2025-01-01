'use client';

import type { DropResult } from '@hello-pangea/dnd';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  const updateTimeoutRef = useRef<NodeJS.Timeout>();

  // Sync with initialModules when they change
  useEffect(() => {
    setModules(initialModules);
  }, [initialModules]);

  // Debounced update function
  const debouncedUpdate = useCallback(
    (updatedModules: Module[]) => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      updateTimeoutRef.current = setTimeout(() => {
        onUpdate(updatedModules);
      }, 300);
    },
    [onUpdate]
  );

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
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Module added successfully');
      } catch (error) {
        console.error('Error adding module:', error);
        toast.error('Failed to add module');
      }
    },
    [courseId, debouncedUpdate]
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
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Module updated successfully');
      } catch (error) {
        console.error('Error updating module:', error);
        toast.error('Failed to update module');
      }
    },
    [debouncedUpdate]
  );

  const handleModuleDelete = useCallback(
    (moduleId: number) => {
      try {
        setModules((currentModules) => {
          const updatedModules = currentModules
            .filter((m) => m.id !== moduleId)
            .map((m, index) => ({ ...m, order: index + 1 }));
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Module deleted successfully');
      } catch (error) {
        console.error('Error deleting module:', error);
        toast.error('Failed to delete module');
      }
    },
    [debouncedUpdate]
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
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Chapter added successfully');
      } catch (error) {
        console.error('Error adding chapter:', error);
        toast.error('Failed to add chapter');
      }
    },
    [debouncedUpdate]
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
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Chapter updated successfully');
      } catch (error) {
        console.error('Error updating chapter:', error);
        toast.error('Failed to update chapter');
      }
    },
    [debouncedUpdate]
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
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Chapter deleted successfully');
      } catch (error) {
        console.error('Error deleting chapter:', error);
        toast.error('Failed to delete chapter');
      }
    },
    [debouncedUpdate]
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

            debouncedUpdate(reorderedModules);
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

            debouncedUpdate(newModules);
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
    [debouncedUpdate]
  );

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, []);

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
