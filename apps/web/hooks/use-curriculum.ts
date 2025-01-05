'use client';

import type {
  Chapter,
  Module,
} from '@/app/(authenticated)/admin/courses/create/components/types';
import type { DropResult } from '@hello-pangea/dnd';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { useCallback, useEffect, useRef, useState } from 'react';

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
  const modulesRef = useRef<Module[]>(modules);

  // Keep ref in sync with state
  useEffect(() => {
    modulesRef.current = modules;
  }, [modules]);

  // Sync with initialModules when they change
  useEffect(() => {
    if (JSON.stringify(initialModules) !== JSON.stringify(modulesRef.current)) {
      setModules(initialModules);
    }
  }, [initialModules]);

  // Debounced update function with error handling
  const debouncedUpdate = useCallback(
    (updatedModules: Module[]) => {
      try {
        if (updateTimeoutRef.current) {
          clearTimeout(updateTimeoutRef.current);
        }

        // Validate modules before updating
        if (!Array.isArray(updatedModules)) {
          throw new Error('Invalid modules data');
        }

        updateTimeoutRef.current = setTimeout(() => {
          onUpdate(updatedModules);
        }, 300);
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error in debouncedUpdate:', error);
        toast.error('Failed to save changes');
      }
    },
    [onUpdate]
  );

  // Utility function to generate unique IDs
  const generateId = useCallback(() => {
    return Date.now() + Math.floor(Math.random() * 1000);
  }, []);

  // Utility function to update module orders
  const updateModuleOrders = useCallback((modules: Module[]): Module[] => {
    return modules.map((module, index) => ({
      ...module,
      order: index + 1,
    }));
  }, []);

  // Utility function to update chapter orders
  const updateChapterOrders = useCallback((chapters: Chapter[]): Chapter[] => {
    return chapters.map((chapter, index) => ({
      ...chapter,
      order: index + 1,
    }));
  }, []);

  const handleModuleAdd = useCallback(
    (data: { title: string; description?: string }) => {
      try {
        setModules((currentModules) => {
          const newModule: Module = {
            id: generateId(),
            title: data.title.trim(),
            description: data.description?.trim(),
            courseId,
            order: currentModules.length + 1,
            chapters: [],
          };
          const updatedModules = updateModuleOrders([
            ...currentModules,
            newModule,
          ]);
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Module added successfully');
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error adding module:', error);
        toast.error('Failed to add module');
      }
    },
    [courseId, debouncedUpdate, generateId, updateModuleOrders]
  );

  const handleModuleEdit = useCallback(
    (moduleId: number, data: { title: string; description?: string }) => {
      try {
        if (!data.title.trim()) {
          throw new Error('Module title is required');
        }

        setModules((currentModules) => {
          const updatedModules = currentModules.map((m) =>
            m.id === moduleId
              ? {
                  ...m,
                  title: data.title.trim(),
                  description: data.description?.trim(),
                }
              : m
          );
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Module updated successfully');
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error updating module:', error);
        toast.error(
          error instanceof Error ? error.message : 'Failed to update module'
        );
      }
    },
    [debouncedUpdate]
  );

  const handleModuleDelete = useCallback(
    (moduleId: number) => {
      try {
        setModules((currentModules) => {
          const moduleToDelete = currentModules.find((m) => m.id === moduleId);
          if (!moduleToDelete) {
            throw new Error('Module not found');
          }

          const updatedModules = updateModuleOrders(
            currentModules.filter((m) => m.id !== moduleId)
          );
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Module deleted successfully');
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error deleting module:', error);
        toast.error(
          error instanceof Error ? error.message : 'Failed to delete module'
        );
      }
    },
    [debouncedUpdate, updateModuleOrders]
  );

  const handleChapterAdd = useCallback(
    (
      moduleId: number,
      data: { title: string; description?: string; isPreview: boolean }
    ) => {
      try {
        if (!data.title.trim()) {
          throw new Error('Chapter title is required');
        }

        setModules((currentModules) => {
          const moduleIndex = currentModules.findIndex(
            (m) => m.id === moduleId
          );
          if (moduleIndex === -1) {
            throw new Error('Module not found');
          }

          const newChapter: Chapter = {
            id: generateId(),
            moduleId,
            order: currentModules[moduleIndex].chapters.length + 1,
            title: data.title.trim(),
            description: data.description?.trim(),
            isPreview: data.isPreview,
          };

          const updatedModules = currentModules.map((m, i) =>
            i === moduleIndex
              ? {
                  ...m,
                  chapters: updateChapterOrders([...m.chapters, newChapter]),
                }
              : m
          );
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Chapter added successfully');
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error adding chapter:', error);
        toast.error(
          error instanceof Error ? error.message : 'Failed to add chapter'
        );
      }
    },
    [debouncedUpdate, generateId, updateChapterOrders]
  );

  const handleChapterEdit = useCallback(
    (
      moduleId: number,
      chapterId: number,
      data: { title: string; description?: string; isPreview: boolean }
    ) => {
      try {
        if (!data.title.trim()) {
          throw new Error('Chapter title is required');
        }

        setModules((currentModules) => {
          const moduleIndex = currentModules.findIndex(
            (m) => m.id === moduleId
          );
          if (moduleIndex === -1) {
            throw new Error('Module not found');
          }

          const updatedModules = currentModules.map((m) =>
            m.id === moduleId
              ? {
                  ...m,
                  chapters: m.chapters.map((ch) =>
                    ch.id === chapterId
                      ? {
                          ...ch,
                          title: data.title.trim(),
                          description: data.description?.trim(),
                          isPreview: data.isPreview,
                        }
                      : ch
                  ),
                }
              : m
          );
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Chapter updated successfully');
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error updating chapter:', error);
        toast.error(
          error instanceof Error ? error.message : 'Failed to update chapter'
        );
      }
    },
    [debouncedUpdate]
  );

  const handleChapterDelete = useCallback(
    (moduleId: number, chapterId: number) => {
      try {
        setModules((currentModules) => {
          const moduleIndex = currentModules.findIndex(
            (m) => m.id === moduleId
          );
          if (moduleIndex === -1) {
            throw new Error('Module not found');
          }

          const updatedModules = currentModules.map((m) =>
            m.id === moduleId
              ? {
                  ...m,
                  chapters: updateChapterOrders(
                    m.chapters.filter((ch) => ch.id !== chapterId)
                  ),
                }
              : m
          );
          debouncedUpdate(updatedModules);
          return updatedModules;
        });
        toast.success('Chapter deleted successfully');
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error deleting chapter:', error);
        toast.error(
          error instanceof Error ? error.message : 'Failed to delete chapter'
        );
      }
    },
    [debouncedUpdate, updateChapterOrders]
  );

  const handleDragEnd = useCallback(
    (result: DropResult) => {
      if (!result.destination) return;

      const { source, destination, type } = result;

      try {
        // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
        setModules((currentModules) => {
          const updatedModules = [...currentModules];

          if (type === 'module') {
            const [movedModule] = updatedModules.splice(source.index, 1);
            updatedModules.splice(destination.index, 0, movedModule);
            const reorderedModules = updateModuleOrders(updatedModules);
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

            // Validate indices
            if (
              Number.isNaN(sourceModuleIndex) ||
              Number.isNaN(destModuleIndex) ||
              sourceModuleIndex < 0 ||
              destModuleIndex < 0 ||
              sourceModuleIndex >= updatedModules.length ||
              destModuleIndex >= updatedModules.length
            ) {
              throw new Error('Invalid module indices');
            }

            // Create a new array to avoid mutation
            const newModules = updatedModules.map((module) => ({
              ...module,
              chapters: [...module.chapters],
            }));

            const sourceModule = newModules[sourceModuleIndex];
            const destModule = newModules[destModuleIndex];

            if (!sourceModule || !destModule) {
              throw new Error('Module not found');
            }

            // Remove chapter from source
            const [movedChapter] = sourceModule.chapters.splice(
              source.index,
              1
            );
            if (!movedChapter) {
              throw new Error('Chapter not found');
            }

            // Update chapter's moduleId if moving between modules
            const updatedChapter = {
              ...movedChapter,
              moduleId: destModule.id,
            };

            // Add chapter to destination
            destModule.chapters.splice(destination.index, 0, updatedChapter);

            // Update chapter orders
            sourceModule.chapters = updateChapterOrders(sourceModule.chapters);
            destModule.chapters = updateChapterOrders(destModule.chapters);

            debouncedUpdate(newModules);
            return newModules;
          }

          return currentModules;
        });
        toast.success('Order updated successfully');
      } catch (error) {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Error updating order:', error);
        toast.error(
          error instanceof Error ? error.message : 'Failed to update order'
        );
      }
    },
    [debouncedUpdate, updateModuleOrders, updateChapterOrders]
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
