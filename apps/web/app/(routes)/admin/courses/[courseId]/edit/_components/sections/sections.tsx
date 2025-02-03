'use client';

import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { PlusIcon } from '@radix-ui/react-icons';
import { Button } from '@learnify/design-system/components/ui/button';
import { ScrollArea } from '@learnify/design-system/components/ui/scroll-area';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { ContentCard } from './components/content/content-card';
import { SectionCard } from './components/section/section-card';
import { useContent } from './hooks/use-content';
import { useSection } from './hooks/use-section';

interface SectionsProps {
  courseId: string;
}

export function Sections({ courseId }: SectionsProps) {
  const {
    sections,
    isLoading,
    expandedSections,
    isPending,
    error,
    loadSections,
    toggleSection,
    addSection,
    updateSection,
    deleteSection,
    reorderSection,
  } = useSection(courseId);

  const {
    expandedContents,
    isPending: isContentPending,
    error: contentError,
    toggleContent,
    addContent,
    updateContent,
    deleteContent,
    reorderContent,
  } = useContent(courseId, sections, updateSection);

  useEffect(() => {
    loadSections();
  }, [loadSections]);

  if (error || contentError) {
    return (
      <div className="flex min-h-[600px] items-center justify-center">
        <div className="text-center">
          <p className="font-medium text-destructive">
            Failed to load sections
          </p>
          <p className="mt-1 text-muted-foreground text-sm">
            {error?.message || contentError?.message}
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        {[...new Array(3)].map((_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <div className="space-y-2 pl-16">
              {[...new Array(2)].map((_, j) => (
                <Skeleton key={j} className="h-12 w-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const onDragEnd = (result: DropResult) => {
    if (!result.destination || isPending || isContentPending) return;

    const { source, destination, type } = result;

    if (type === 'section') {
      reorderSection(source.index, destination.index);
    } else if (type === 'content') {
      const [sectionId] = result.draggableId.split('-content-');
      const section = sections.find((s) => s.id === sectionId);
      if (!section?.contents) return;

      reorderContent(sectionId, source.index, destination.index);
    }
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="relative flex min-h-[600px] flex-col">
        <div className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <h2 className="font-semibold text-lg">Course Content</h2>
              <div className="flex items-center text-muted-foreground text-sm">
                <span>{sections?.length || 0} sections</span>
                <span className="mx-2">•</span>
                <span>
                  {(sections || []).reduce(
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
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      addSection();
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
                        onUpdate={(updates) =>
                          updateSection(section.id, updates)
                        }
                        onDelete={() => deleteSection(section.id)}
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
                                      addContent(section.id);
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
                                  {section.contents?.map((content, index) => (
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
                                        index={index}
                                        isExpanded={expandedContents.includes(
                                          content.id
                                        )}
                                        onToggleExpand={() =>
                                          toggleContent(content.id)
                                        }
                                        onUpdate={(updates) =>
                                          updateContent(
                                            section.id,
                                            content.id,
                                            updates
                                          )
                                        }
                                        onDelete={() =>
                                          deleteContent(section.id, content.id)
                                        }
                                        isPending={
                                          isPending || isContentPending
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
    </DragDropContext>
  );
}
