'use client';

import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { PlusIcon } from '@radix-ui/react-icons';
import { Button } from '@learnify/design-system/components/ui/button';
import { ScrollArea } from '@learnify/design-system/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import type { Section } from '@learnify/types';
import { AnimatePresence, motion } from 'motion/react';
import { ContentCard } from './components/content/content-card';
import { SectionCard } from './components/section/section-card';
import { useContent } from './hooks/use-content';
import { useSection } from './hooks/use-section';

interface SectionsProps {
  sections: Section[];
  onSectionsChange: (sections: Section[]) => void;
}

export function Sections({ sections, onSectionsChange }: SectionsProps) {
  const {
    expandedSections,
    toggleSection,
    addSection,
    updateSection,
    deleteSection,
  } = useSection(sections, onSectionsChange);

  const {
    expandedContents,
    toggleContent,
    addContent,
    updateContent,
    deleteContent,
  } = useContent(sections, onSectionsChange);

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const { source, destination, type } = result;

    if (type === 'section') {
      const reorderedSections = Array.from(sections);
      const [removed] = reorderedSections.splice(source.index, 1);
      reorderedSections.splice(destination.index, 0, removed);

      const updatedSections = reorderedSections.map((section, index) => ({
        ...section,
        position: index,
      }));

      onSectionsChange(updatedSections);
    } else if (type === 'content') {
      const [sectionId] = result.draggableId.split('-content-');
      const section = sections.find((s) => s.id === sectionId);
      if (!section?.contents) return;

      const reorderedContents = Array.from(section.contents);
      const [removed] = reorderedContents.splice(source.index, 1);
      reorderedContents.splice(destination.index, 0, removed);

      const updatedContents = reorderedContents.map((content, index) => ({
        ...content,
        position: index,
      }));

      const updatedSections = sections.map((s) =>
        s.id === sectionId ? { ...s, contents: updatedContents } : s
      );

      onSectionsChange(updatedSections);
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
                    onClick={addSection}
                    className="group relative flex items-center gap-1.5"
                  >
                    <PlusIcon className="h-4 w-4 transition-transform group-hover:scale-110" />
                    Add Section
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
                                    onClick={() => addContent(section.id)}
                                    className="h-8 px-3"
                                  >
                                    <PlusIcon className="mr-1 h-3.5 w-3.5" />
                                    Add Lecture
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
