'use client';

import { DragDropContext, type DropResult, Droppable } from '@hello-pangea/dnd';
import { PlusIcon } from '@radix-ui/react-icons';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@learnify/design-system/components/ui/dialog';
import { ScrollArea } from '@learnify/design-system/components/ui/scroll-area';
import type { Section } from '@learnify/types/src/course';
import { Loader2, Trash2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import { SectionCard } from './components/section/section-card';
import { useSections } from './hooks/use-section';
import { Loading } from './loading';

interface SectionsManagerProps {
  courseId: string;
}

export function SectionsManager({ courseId }: SectionsManagerProps) {
  const {
    sections,
    isLoading,
    isPending,
    addSection,
    reorderSection,
    updateSection,
    deleteSection,
  } = useSections(courseId);

  // Consolidate state into a single object
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    section: Section | null;
    isDeleting: boolean;
  }>({
    isOpen: false,
    section: null,
    isDeleting: false,
  });

  // Handle dragging sections
  const onDragEnd = useCallback(
    (result: DropResult) => {
      if (!result.destination) return;
      if (result.source.index !== result.destination.index) {
        reorderSection(result.source.index, result.destination.index);
      }
    },
    [reorderSection]
  );

  // Handle delete button click
  const handleDeleteClick = (section: Section) => {
    setDeleteDialog({
      isOpen: true,
      section,
      isDeleting: false,
    });
  };

  // Handle delete confirmation
  const handleConfirmDelete = async (sectionId: string) => {
    if (!sectionId) return;
    setDeleteDialog((prev) => ({ ...prev, isDeleting: true }));

    // Use the deleteSectionById function from the hook to handle deletion
    await deleteSection(sectionId);

    // After deletion, close the dialog and reset the state
    setDeleteDialog({
      isOpen: false,
      section: null,
      isDeleting: false,
    });
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <Loading />
      </div>
    );
  }

  return (
    <div className="relative flex flex-col">
      <div className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <h2 className="font-semibold text-lg">Course Content</h2>
          <Button
            variant="default"
            size="sm"
            onClick={(e) => {
              e.preventDefault();
              addSection();
            }}
            disabled={isPending}
          >
            <PlusIcon className="h-4 w-4" />
            {isPending ? 'Adding...' : 'Add Section'}
          </Button>
        </div>
      </div>
      <DragDropContext onDragEnd={onDragEnd}>
        <ScrollArea className="flex-1 p-6">
          <Droppable droppableId="sections">
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="space-y-6"
              >
                {sections.map((section, index) => (
                  <SectionCard
                    key={section.id}
                    section={section}
                    index={index}
                    onUpdate={(updates) => updateSection(section.id, updates)}
                    onDelete={() => handleDeleteClick(section)} // Trigger the dialog on delete
                    isExpanded={false}
                    onToggleExpand={() => {}}
                  />
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </ScrollArea>
      </DragDropContext>

      {/* Delete confirmation dialog */}
      <Dialog
        open={deleteDialog.isOpen}
        onOpenChange={(isOpen) =>
          setDeleteDialog((prev) => ({ ...prev, isOpen }))
        }
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Section</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the section "
              {deleteDialog.section?.title}"? This action will also delete all
              its contents, and it cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={async () =>
                // biome-ignore lint/style/noNonNullAssertion: <explanation>
                await handleConfirmDelete(deleteDialog.section?.id!)
              }
              disabled={deleteDialog.isDeleting}
            >
              {deleteDialog.isDeleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
