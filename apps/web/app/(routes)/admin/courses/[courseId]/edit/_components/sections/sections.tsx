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
import { toast } from '@learnify/design-system/components/ui/sonner';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { debounce } from 'lodash';
import { Loader2, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';

import { CreateContentDialog } from '@/components/dialogs/create-content-dialoge';
import type {
  Content,
  ContentType,
  ReorderContentData,
  UpdateContentData,
} from '@learnify/types/src';
import { ContentCard } from './components/content/content-card';
import { SectionCard } from './components/section/section-card';
import { useContent } from './hooks/use-content';
import { useSections } from './hooks/use-section';
import { SectionSkeleton } from './loading';

// Define a type for items that can be deleted.
type DeleteItem =
  | {
      type: 'section';
      id: string;
      title: string;
    }
  | {
      type: 'content';
      sectionId: string;
      id: string;
      title: string;
    };

interface SectionsProps {
  courseId: string;
}

export function SectionsManager({ courseId }: SectionsProps) {
  // useSections now returns setSections so we can update state optimistically.
  const {
    sections,
    setSections,
    isLoading,
    isPending,
    loadSections,
    addSection,
    deleteSection,
    reorderSection,
    expandedSections,
    toggleSection,
    updateSection,
  } = useSections(courseId);

  const {
    expandedContents,
    isPending: isContentPending,
    toggleContent,
    addContent,
    updateContent,
    deleteContent,
    reorderContent,
  } = useContent();

  // State for the Create Content Dialog.
  const [selectedSectionForContent, setSelectedSectionForContent] = useState<
    string | null
  >(null);

  // Load sections on mount.
  useEffect(() => {
    loadSections();
  }, [loadSections]);

  // ---------------------------
  // OPTIMISTIC CONTENT ACTIONS
  // ---------------------------
  // Updated handler that accepts custom data from the dialog.
  const handleAddContentDialog = useCallback(
    async (
      sectionId: string,
      data: Partial<{ title: string; type: ContentType }>
    ) => {
      const newContent = await addContent(sectionId, data);
      if (newContent) {
        setSections((prev) =>
          prev.map((section) =>
            section.id === sectionId
              ? {
                  ...section,
                  contents: [...(section.contents || []), newContent],
                }
              : section
          )
        );
      }
    },
    [addContent, setSections]
  );

  // Debounced function to handle actual API calls
  const debouncedUpdateContent = useCallback(
    debounce(
      async (
        sectionId: string,
        contentId: string,
        updates: Partial<UpdateContentData>
      ) => {
        return await updateContent(sectionId, contentId, updates);
      },
      1000,
      { leading: false, trailing: true, maxWait: 3000 }
    ),
    []
  );

  const handleUpdateContent = useCallback(
    async (
      sectionId: string,
      contentId: string,
      updates: Partial<UpdateContentData>
    ): Promise<Content | undefined> => {
      // Check for changes (if no fields changed, return early)
      if (!Object.keys(updates).length) return;

      // Optimistically update local state immediately
      setSections((prev) =>
        prev.map((section) =>
          section.id === sectionId
            ? {
                ...section,
                contents:
                  section.contents?.map((c) =>
                    c.id === contentId ? ({ ...c, ...updates } as Content) : c
                  ) ?? [],
              }
            : section
        )
      );

      return debouncedUpdateContent(sectionId, contentId, updates);
    },
    [setSections, debouncedUpdateContent]
  );

  const handleDeleteContent = useCallback(
    async (sectionId: string, contentId: string) => {
      const success = await deleteContent(sectionId, contentId);
      if (success) {
        setSections((prev) =>
          prev.map((section) =>
            section.id === sectionId
              ? {
                  ...section,
                  contents: (section.contents || []).filter(
                    (c) => c.id !== contentId
                  ),
                }
              : section
          )
        );
      }
    },
    [deleteContent, setSections]
  );

  const handleReorderContent = useCallback(
    async (
      sectionId: string,
      sourceIndex: number,
      destinationIndex: number
    ) => {
      const section = sections.find((s) => s.id === sectionId);
      if (!section || !section.contents || sourceIndex === destinationIndex) {
        return;
      }
      // Create copies of the original and updated contents.
      const originalContents = [...section.contents];
      const updatedContents = Array.from(section.contents);
      const [movedContent] = updatedContents.splice(sourceIndex, 1);
      updatedContents.splice(destinationIndex, 0, movedContent);

      // Optimistically update the UI immediately.
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId ? { ...s, contents: updatedContents } : s
        )
      );

      // Prepare the reorder payload.
      const targetContent = originalContents[destinationIndex];
      if (!movedContent || !targetContent) return;
      const reorderData: ReorderContentData = {
        sourceContentId: movedContent.id,
        targetContentId: targetContent.id,
        position: destinationIndex > sourceIndex ? 'after' : 'before',
      };

      // Call the API.
      const success = await reorderContent(sectionId, reorderData);
      if (!success) {
        setSections((prev) =>
          prev.map((s) =>
            s.id === sectionId ? { ...s, contents: originalContents } : s
          )
        );
        toast.error('Failed to reorder lectures');
        return;
      }
    },
    [sections, reorderContent, setSections]
  );

  // ---------------------------
  // DRAG-AND-DROP HANDLER
  // ---------------------------
  const onDragEnd = useCallback(
    async (result: DropResult) => {
      if (!result.destination || isPending || isContentPending) return;
      const { source, destination, type } = result;

      if (type === 'section') {
        await reorderSection(source.index, destination.index);
      } else if (type === 'content') {
        const [sectionId] = result.draggableId.split('-content-');
        await handleReorderContent(sectionId, source.index, destination.index);
      }
    },
    [isPending, isContentPending, reorderSection, handleReorderContent]
  );

  // ---------------------------
  // UNIFIED DELETE DIALOG STATE & HANDLERS
  // ---------------------------
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    item: DeleteItem | null;
    isDeleting: boolean;
  }>({ isOpen: false, item: null, isDeleting: false });

  const handleDeleteClick = useCallback((item: DeleteItem) => {
    setDeleteDialog({ isOpen: true, item, isDeleting: false });
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteDialog.item) return;
    setDeleteDialog((prev) => ({ ...prev, isDeleting: true }));
    if (deleteDialog.item.type === 'section') {
      await deleteSection(deleteDialog.item.id);
    } else {
      const { sectionId, id } = deleteDialog.item;
      await handleDeleteContent(sectionId, id);
    }
    setDeleteDialog({ isOpen: false, item: null, isDeleting: false });
  }, [deleteDialog, deleteSection, handleDeleteContent]);

  if (isLoading) {
    return <SectionSkeleton />;
  }

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="relative flex min-h-[600px] flex-col">
        {/* Header */}
        <div className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <h2 className="font-semibold text-lg">Course Content</h2>
              <div className="flex items-center text-muted-foreground text-sm">
                <span>{sections.length} sections</span>
                <span className="mx-2">•</span>
                <span>
                  {sections.reduce(
                    (acc, section) => acc + (section.contents?.length || 0),
                    0
                  )}{' '}
                  lectures
                </span>
              </div>
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={async (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      await addSection();
                    }}
                    type="button"
                    className="group relative flex items-center gap-1.5"
                    disabled={isPending}
                  >
                    <PlusIcon className="h-4 w-4 transition-transform group-hover:scale-110" />
                    {isPending ? 'Adding...' : 'Add Section'}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left" align="center">
                  <p className="text-sm">Add a new course section</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>

        {/* Main content */}
        <ScrollArea className="flex-1 p-6">
          <Droppable droppableId="sections" type="section">
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="space-y-6"
              >
                <AnimatePresence mode="popLayout">
                  {sections.map((section, index) => (
                    <motion.div
                      key={section.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.2 }}
                    >
                      <SectionCard
                        section={section}
                        index={index}
                        isExpanded={expandedSections.includes(section.id)}
                        onToggleExpand={() => toggleSection(section.id)}
                        onDelete={() =>
                          handleDeleteClick({
                            type: 'section',
                            id: section.id,
                            title: section.title,
                          })
                        }
                        onUpdate={(updates) =>
                          updateSection(section.id, updates)
                        }
                        isPending={isPending || isContentPending}
                      >
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="text-muted-foreground text-sm">
                              {section.contents?.length || 0} lectures
                            </div>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setSelectedSectionForContent(section.id);
                                    }}
                                    type="button"
                                    className="h-8 px-3"
                                    disabled={isPending || isContentPending}
                                  >
                                    <PlusIcon className="mr-1 h-3.5 w-3.5" />
                                    {isContentPending
                                      ? 'Adding...'
                                      : 'Add Lecture'}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent side="left" align="center">
                                  <p className="text-sm">
                                    Add a new lecture to this section
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>

                          {/* Contents droppable within the section */}
                          <Droppable
                            droppableId={`section-${section.id}`}
                            type="content"
                          >
                            {(provided) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.droppableProps}
                                className="space-y-3"
                              >
                                <AnimatePresence mode="popLayout">
                                  {section.contents?.map((content, idx) => (
                                    <motion.div
                                      key={content.id}
                                      initial={{ opacity: 0, x: -20 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      exit={{ opacity: 0, x: 20 }}
                                      transition={{ duration: 0.15 }}
                                    >
                                      <ContentCard
                                        section={section}
                                        content={content}
                                        index={idx}
                                        isExpanded={expandedContents.includes(
                                          content.id
                                        )}
                                        onToggleExpand={() =>
                                          toggleContent(content.id)
                                        }
                                        onUpdate={(updates) =>
                                          handleUpdateContent(
                                            section.id,
                                            content.id,
                                            updates
                                          )
                                        }
                                        onDelete={() =>
                                          handleDeleteClick({
                                            type: 'content',
                                            sectionId: section.id,
                                            id: content.id,
                                            title: content.title,
                                          })
                                        }
                                      />
                                    </motion.div>
                                  ))}
                                </AnimatePresence>
                                {provided.placeholder}
                              </div>
                            )}
                          </Droppable>
                        </div>
                      </SectionCard>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </ScrollArea>
      </div>

      {/* Unified Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.isOpen}
        onOpenChange={(isOpen) =>
          setDeleteDialog((prev) => ({ ...prev, isOpen }))
        }
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Delete{' '}
              {deleteDialog.item?.type === 'section' ? 'Section' : 'Lecture'}
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the{' '}
              {deleteDialog.item?.type === 'section' ? 'section' : 'lecture'} "
              {deleteDialog.item?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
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

      {/* Render the Create Content Dialog if a section is selected */}
      {selectedSectionForContent && (
        <CreateContentDialog
          sectionId={selectedSectionForContent}
          open={true}
          onOpenChange={(open) => {
            if (!open) setSelectedSectionForContent(null);
          }}
          onAddContent={handleAddContentDialog}
          isLoading={isContentPending}
        />
      )}
    </DragDropContext>
  );
}
