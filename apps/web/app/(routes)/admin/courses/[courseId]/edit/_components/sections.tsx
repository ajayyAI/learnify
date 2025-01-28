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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learnify/design-system/components/ui/select';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import {
  type Content,
  ContentState,
  ContentType,
  type Section,
} from '@learnify/types';
import { useState } from 'react';
import type * as React from 'react';

interface SectionsProps {
  sections: Section[];
  onSectionsChange: (sections: Section[]) => void;
}

export function Sections({ sections, onSectionsChange }: SectionsProps) {
  const [expandedSections, setExpandedSections] = useState<string[]>([]);

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const addSection = (e: React.MouseEvent) => {
    e.preventDefault();
    const newSection: Section = {
      id: `temp-${Date.now()}`,
      courseId: '',
      title: 'New Section',
      description: '',
      order: sections.length,
      contents: [],
      createdAt: new Date(),
      updatedAt: new Date(),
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
        order: index,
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
        order: index,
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
      order: section.contents?.length || 0,
      state: ContentState.DRAFT,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    updateSection(sectionId, {
      contents: [...(section.contents || []), newContent],
    });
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

    updateSection(sectionId, { contents: updatedContents });
  };

  const deleteContent = (sectionId: string, contentId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    if (!section || !section.contents) return;

    const updatedContents = section.contents.filter(
      (content) => content.id !== contentId
    );

    updateSection(sectionId, { contents: updatedContents });
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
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
                {(provided) => (
                  <Card ref={provided.innerRef} {...provided.draggableProps}>
                    <Collapsible
                      open={expandedSections.includes(section.id)}
                      onOpenChange={() => toggleSection(section.id)}
                    >
                      <CardHeader className="flex flex-row items-center space-x-4 space-y-0">
                        <div
                          {...provided.dragHandleProps}
                          className="cursor-move"
                        >
                          <DragHandleDots2Icon className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="flex-1">
                          <Input
                            value={section.title}
                            onChange={(e) =>
                              updateSection(section.id, {
                                title: e.target.value,
                              })
                            }
                            className="h-auto font-semibold text-lg"
                          />
                        </div>
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <ChevronDownIcon className="h-4 w-4" />
                          </Button>
                        </CollapsibleTrigger>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteSection(section.id)}
                        >
                          <TrashIcon className="h-4 w-4" />
                        </Button>
                      </CardHeader>
                      <CollapsibleContent>
                        <CardContent className="space-y-4">
                          <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea
                              value={section.description || ''}
                              onChange={(e) =>
                                updateSection(section.id, {
                                  description: e.target.value,
                                })
                              }
                              placeholder="Enter section description"
                            />
                          </div>

                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <Label>Content</Label>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => addContent(section.id)}
                              >
                                <PlusIcon className="mr-2 h-4 w-4" />
                                Add Content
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
                                  className="space-y-4"
                                >
                                  {section.contents?.map((content, index) => (
                                    <Draggable
                                      key={content.id}
                                      draggableId={`${section.id}-content-${content.id}`}
                                      index={index}
                                    >
                                      {(provided) => (
                                        <Card
                                          ref={provided.innerRef}
                                          {...provided.draggableProps}
                                        >
                                          <CardContent className="pt-6">
                                            <div className="grid gap-4">
                                              <div className="flex items-center gap-4">
                                                <div
                                                  {...provided.dragHandleProps}
                                                  className="cursor-move"
                                                >
                                                  <DragHandleDots2Icon className="h-5 w-5 text-muted-foreground" />
                                                </div>
                                                <div className="flex-1">
                                                  <Input
                                                    value={content.title}
                                                    onChange={(e) =>
                                                      updateContent(
                                                        section.id,
                                                        content.id,
                                                        {
                                                          title: e.target.value,
                                                        }
                                                      )
                                                    }
                                                    placeholder="Content title"
                                                  />
                                                </div>
                                                <Select
                                                  value={content.type}
                                                  onValueChange={(value) =>
                                                    updateContent(
                                                      section.id,
                                                      content.id,
                                                      {
                                                        type: value as ContentType,
                                                      }
                                                    )
                                                  }
                                                >
                                                  <SelectTrigger className="w-[140px]">
                                                    <SelectValue />
                                                  </SelectTrigger>
                                                  <SelectContent>
                                                    <SelectItem
                                                      value={ContentType.VIDEO}
                                                    >
                                                      Video
                                                    </SelectItem>
                                                    <SelectItem
                                                      value={
                                                        ContentType.DOCUMENT
                                                      }
                                                    >
                                                      Document
                                                    </SelectItem>
                                                    <SelectItem
                                                      value={ContentType.QUIZ}
                                                    >
                                                      Quiz
                                                    </SelectItem>
                                                  </SelectContent>
                                                </Select>
                                                <Button
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={() =>
                                                    deleteContent(
                                                      section.id,
                                                      content.id
                                                    )
                                                  }
                                                >
                                                  <TrashIcon className="h-4 w-4" />
                                                </Button>
                                              </div>
                                              <Textarea
                                                value={
                                                  content.description || ''
                                                }
                                                onChange={(e) =>
                                                  updateContent(
                                                    section.id,
                                                    content.id,
                                                    {
                                                      description:
                                                        e.target.value,
                                                    }
                                                  )
                                                }
                                                placeholder="Content description"
                                                className="h-20"
                                              />
                                            </div>
                                          </CardContent>
                                        </Card>
                                      )}
                                    </Draggable>
                                  ))}
                                  {provided.placeholder}
                                </div>
                              )}
                            </Droppable>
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

      <Button variant="outline" className="w-full" onClick={addSection}>
        <PlusIcon className="mr-2 h-4 w-4" />
        Add Section
      </Button>
    </DragDropContext>
  );
}
