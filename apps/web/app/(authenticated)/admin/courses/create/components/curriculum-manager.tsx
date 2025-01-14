'use client';

import { useCurriculum } from '@/hooks/use-curriculum';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { ChapterModal } from './chapter/chapter-modal';
import { ModuleCard } from './modules/module-card';
import { ModuleModal } from './modules/module-modal';
import type { Chapter, Module } from './types';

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
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [editingChapter, setEditingChapter] = useState<{
    moduleId: number;
    chapter?: Chapter;
  } | null>(null);

  const {
    modules,
    handleModuleAdd,
    handleModuleEdit,
    handleModuleDelete,
    handleChapterAdd,
    handleChapterEdit,
    handleChapterDelete,
    handleDragEnd,
  } = useCurriculum({
    courseId,
    initialModules,
    onUpdate,
  });

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="space-y-6">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-lg">Course Curriculum</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsModuleModalOpen(true)}
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:block">Add Module</span>
            </Button>
          </div>
        </Card>

        <Droppable droppableId="modules" type="module">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="space-y-4"
            >
              {modules.map((module, index) => (
                <ModuleCard
                  key={module.id}
                  module={module}
                  index={index}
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
              ))}
              {provided.placeholder}

              {modules.length === 0 && (
                <Card className="flex flex-col items-center justify-center p-8">
                  <p className="text-center text-muted-foreground">
                    No modules added yet. Click the "Add Module" button to get
                    started.
                  </p>
                </Card>
              )}
            </div>
          )}
        </Droppable>
      </div>

      <ModuleModal
        open={isModuleModalOpen || editingModule !== null}
        onClose={() => {
          setIsModuleModalOpen(false);
          setEditingModule(null);
        }}
        onSubmit={(data) => {
          if (editingModule) {
            handleModuleEdit(editingModule.id, data);
          } else {
            handleModuleAdd(data);
          }
        }}
        module={editingModule || undefined}
      />

      <ChapterModal
        open={editingChapter !== null}
        onClose={() => setEditingChapter(null)}
        onSubmit={(data) => {
          if (editingChapter) {
            if (editingChapter.chapter) {
              handleChapterEdit(
                editingChapter.moduleId,
                editingChapter.chapter.id,
                data
              );
            } else {
              handleChapterAdd(editingChapter.moduleId, data);
            }
          }
        }}
        moduleId={editingChapter ? String(editingChapter.moduleId) : ''}
        chapter={editingChapter?.chapter}
      />
    </DragDropContext>
  );
}
