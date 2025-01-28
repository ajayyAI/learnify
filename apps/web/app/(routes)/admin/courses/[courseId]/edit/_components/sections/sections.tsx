'use client';

import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import {
  ChevronDownIcon,
  DragHandleDots2Icon,
  PlusIcon,
  TrashIcon,
} from '@radix-ui/react-icons';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
} from '@learnify/design-system/components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@learnify/design-system/components/ui/collapsible';
import { Input } from '@learnify/design-system/components/ui/input';
import { Label } from '@learnify/design-system/components/ui/label';
import { Separator } from '@learnify/design-system/components/ui/separator';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import {
  type Content,
  ContentState,
  ContentType,
  type Section,
} from '@learnify/types';
import { useState } from 'react';
import type * as React from 'react';
import { ContentEditor } from './content-editor';

import { cn } from '@learnify/design-system/lib/utils';

interface SectionsProps {
  sections: Section[];
  onSectionsChange: (sections: Section[]) => void;
}

export function Sections({ sections, onSectionsChange }: SectionsProps) {
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const [expandedContents, setExpandedContents] = useState<string[]>([]);

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const toggleContent = (contentId: string) => {
    setExpandedContents((prev) =>
      prev.includes(contentId)
        ? prev.filter((id) => id !== contentId)
        : [...prev, contentId]
    );
  };

  const addSection = (e: React.MouseEvent) => {
    e.preventDefault();
    const newSection: Section = {
      id: `temp-${Date.now()}`,
      courseId: '',
      title: 'New Section',
      description: '',
      position: sections.length,
      contents: [],
    };
    onSectionsChange([...sections, newSection]);
    setExpandedSections((prev) => [...prev, newSection.id]);
  };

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

  const updateSection = (sectionId: string, updates: Partial<Section>) => {
    onSectionsChange(
      sections.map((section) =>
        section.id === sectionId ? { ...section, ...updates } : section
      )
    );
  };

  const deleteSection = (sectionId: string) => {
    onSectionsChange(sections.filter((section) => section.id !== sectionId));
    setExpandedSections((prev) => prev.filter((id) => id !== sectionId));
  };

  const addContent = (sectionId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return;

    const newContent: Content = {
      id: `temp-${Date.now()}`,
      sectionId,
      title: 'New Content',
      description: '',
      type: ContentType.VIDEO,
      position: section.contents?.length || 0,
      state: ContentState.DRAFT,
      isPreview: false,
      isFree: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      videoId: '',
      duration: 0,
    };

    updateSection(sectionId, {
      contents: [...(section.contents || []), newContent],
    });
    setExpandedContents((prev) => [...prev, newContent.id]);
  };

  const updateContent = (
    sectionId: string,
    contentId: string,
    updates: Partial<Content>
  ) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section || !section.contents) return;

    const updatedContents = section.contents.map((content) =>
      content.id === contentId ? { ...content, ...updates } : content
    );

    updateSection(sectionId, { contents: updatedContents as Content[] });
  };

  const deleteContent = (sectionId: string, contentId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section || !section.contents) return;

    const updatedContents = section.contents.filter(
      (content) => content.id !== contentId
    );

    updateSection(sectionId, { contents: updatedContents as Content[] });
    setExpandedContents((prev) => prev.filter((id) => id !== contentId));
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="space-y-6">
        <div className="-mx-6 sticky top-0 z-10 mb-6 bg-background/95 px-6 pt-6 pb-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-2xl tracking-tight">
              Course Sections
            </h2>
            <Button
              variant="outline"
              size="sm"
              className="group relative"
              onClick={addSection}
            >
              <PlusIcon className="mr-2 h-4 w-4 transition-transform group-hover:scale-110" />
              <span className="hidden sm:inline">Add New Section</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
          <Separator className="mt-4" />
        </div>

        <Droppable droppableId="sections" type="section">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="space-y-4"
            >
              {sections.map((section, index) => (
                <Draggable
                  key={section.id}
                  draggableId={section.id}
                  index={index}
                >
                  {(provided, snapshot) => (
                    <Card
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      className={cn(
                        'group relative border-2 transition-all duration-200',
                        snapshot.isDragging
                          ? 'border-primary shadow-lg'
                          : 'border-muted hover:border-muted-foreground/25',
                        'focus-within:border-primary'
                      )}
                    >
                      <Collapsible
                        open={expandedSections.includes(section.id)}
                        onOpenChange={() => toggleSection(section.id)}
                      >
                        <CardHeader className="flex flex-row items-center space-x-4 space-y-0 bg-muted/5 py-4">
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div
                                  {...provided.dragHandleProps}
                                  className="cursor-move"
                                >
                                  <DragHandleDots2Icon className="h-5 w-5 text-muted-foreground hover:text-primary" />
                                </div>
                              </TooltipTrigger>
                              <TooltipContent side="left">
                                <p className="text-sm">
                                  Drag to reorder section
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                          <div className="flex flex-1 items-center space-x-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 font-medium text-primary text-sm">
                              {index + 1}
                            </div>
                            <Input
                              value={section.title}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  title: e.target.value,
                                })
                              }
                              className="-mx-2 h-auto border-none bg-transparent px-0 font-medium text-lg focus-visible:ring-0"
                              placeholder="Section Title"
                            />
                          </div>

                          <div className="flex items-center space-x-1.5">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <CollapsibleTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 hover:bg-muted"
                                    >
                                      <ChevronDownIcon
                                        className={cn(
                                          'h-4 w-4 transition-transform',
                                          expandedSections.includes(
                                            section.id
                                          ) && 'rotate-180'
                                        )}
                                      />
                                      <span className="sr-only">
                                        Toggle section
                                      </span>
                                    </Button>
                                  </CollapsibleTrigger>
                                </TooltipTrigger>
                                <TooltipContent side="left">
                                  <p className="text-sm">
                                    {expandedSections.includes(section.id)
                                      ? 'Collapse section'
                                      : 'Expand section'}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>

                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => deleteSection(section.id)}
                                    className="h-8 w-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                  >
                                    <TrashIcon className="h-4 w-4" />
                                    <span className="sr-only">
                                      Delete section
                                    </span>
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent side="left">
                                  <p className="text-sm">Delete section</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </CardHeader>

                        <CollapsibleContent>
                          <CardContent className="space-y-6 pt-0">
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <Label className="font-medium text-sm">
                                  Description
                                </Label>
                                <Textarea
                                  value={section.description || ''}
                                  onChange={(e) =>
                                    updateSection(section.id, {
                                      description: e.target.value,
                                    })
                                  }
                                  placeholder="Enter section description"
                                  className="min-h-[100px] resize-none"
                                />
                              </div>

                              <Separator />

                              <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                  <Label className="font-medium text-sm">
                                    Content ({section.contents?.length || 0})
                                  </Label>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => addContent(section.id)}
                                    className="group relative"
                                  >
                                    <PlusIcon className="mr-2 h-4 w-4 transition-transform group-hover:scale-110" />
                                    <span className="hidden sm:inline">
                                      Add Content
                                    </span>
                                    <span className="sm:hidden">Add</span>
                                  </Button>
                                </div>

                                <Droppable
                                  droppableId={`section-${section.id}-contents`}
                                  type="content"
                                >
                                  {(provided) => (
                                    <div
                                      ref={provided.innerRef}
                                      {...provided.droppableProps}
                                      className="space-y-3"
                                    >
                                      {section.contents?.map(
                                        (content, index) => (
                                          <ContentEditor
                                            key={content.id}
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
                                              deleteContent(
                                                section.id,
                                                content.id
                                              )
                                            }
                                          />
                                        )
                                      )}
                                      {provided.placeholder}
                                    </div>
                                  )}
                                </Droppable>
                              </div>
                            </div>
                          </CardContent>
                        </CollapsibleContent>
                      </Collapsible>
                    </Card>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </div>
    </DragDropContext>
  );
}
