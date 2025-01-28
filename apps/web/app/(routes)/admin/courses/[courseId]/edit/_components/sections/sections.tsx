'use client';

import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { PlusIcon } from '@radix-ui/react-icons';
import { Button } from '@learnify/design-system/components/ui/button';
import type { Section } from '@learnify/types';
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
      <div className="space-y-6">
        <div className="-mx-6 sticky top-0 z-10 mb-6 bg-background/95 px-6 pt-6 pb-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-2xl tracking-tight">
              Course Sections
            </h2>
            <Button
              variant="secondary"
              size="sm"
              className="group relative flex items-center gap-1.5 px-3 py-1"
              onClick={addSection}
            >
              <PlusIcon className="h-3.5 w-3.5 transition-transform group-hover:scale-110" />
              Add Section
            </Button>
          </div>
        </div>

        <Droppable droppableId="sections" type="section">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="space-y-4"
            >
              {sections.map((section, index) => (
                <SectionCard
                  key={section.id}
                  section={section}
                  index={index}
                  isExpanded={expandedSections.includes(section.id)}
                  onToggleExpand={() => toggleSection(section.id)}
                  onUpdate={(updates) => updateSection(section.id, updates)}
                  onDelete={() => deleteSection(section.id)}
                >
                  <div className="space-y-4">
                    <div className="mb-4 flex justify-end">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => addContent(section.id)}
                        className="h-7 px-2.5 font-medium text-xs"
                      >
                        <PlusIcon className="mr-1 h-3 w-3" />
                        Add Content
                      </Button>
                    </div>

                    <Droppable
                      droppableId={`section-${section.id}`}
                      type="content"
                    >
                      {(provided) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.droppableProps}
                          className="space-y-4"
                        >
                          {section.contents?.map((content, index) => (
                            <ContentCard
                              key={content.id}
                              section={section}
                              content={content}
                              index={index}
                              isExpanded={expandedContents.includes(content.id)}
                              onToggleExpand={() => toggleContent(content.id)}
                              onUpdate={(updates) =>
                                updateContent(section.id, content.id, updates)
                              }
                              onDelete={() =>
                                deleteContent(section.id, content.id)
                              }
                            />
                          ))}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  </div>
                </SectionCard>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </div>
    </DragDropContext>
  );
}
