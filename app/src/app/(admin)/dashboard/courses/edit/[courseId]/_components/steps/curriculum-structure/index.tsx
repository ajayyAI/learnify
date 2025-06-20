'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  restrictToVerticalAxis,
  restrictToParentElement,
} from '@dnd-kit/modifiers';

import { useCourseFormStore, type Chapter, type Lesson } from '../../../store/course-form-store';
import { Button } from '@/components/ui/button';
import { Plus, BookOpen, LayoutList } from 'lucide-react';

import FormSection from '../../forms/form-section';
import ChapterCard from './chapter-card';
import CourseOutlinePreview from './course-outline-preview';

const CurriculumStep: React.FC = () => {
  const { 
    curriculum, 
    updateCurriculum,
    setStepValid,
    setStepCompleted 
  } = useCourseFormStore();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [draggedItem, setDraggedItem] = useState<{ type: 'chapter' | 'lesson'; item: Chapter | Lesson } | null>(null);
  const [expandedChapters, setExpandedChapters] = useState(new Set<string>());
  const [isAddingLesson, setIsAddingLesson] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Update step validation status
  useEffect(() => {
    const hasContent = curriculum.chapters.some(chapter => chapter.lessons.length > 0);
    setStepValid(3, hasContent);
    if (hasContent) {
      setStepCompleted(3, true);
    }
  }, [curriculum.chapters, setStepValid, setStepCompleted]);

  const handleDragStart = useCallback((event: any) => {
    const { active } = event;
    setActiveId(active.id);
    
    // Find the dragged item
    const draggedChapter = curriculum.chapters.find(chapter => chapter.id === active.id);
    if (draggedChapter) {
      setDraggedItem({ type: 'chapter', item: draggedChapter });
      return;
    }

    // Check lessons
    for (const chapter of curriculum.chapters) {
      const draggedLesson = chapter.lessons.find(lesson => lesson.id === active.id);
      if (draggedLesson) {
        setDraggedItem({ type: 'lesson', item: draggedLesson });
        break;
      }
    }
  }, [curriculum.chapters]);

  const handleDragEnd = useCallback((event: any) => {
    const { active, over } = event;
    setActiveId(null);
    setDraggedItem(null);

    if (!over || active.id === over.id) return;

    const newChapters = [...curriculum.chapters];

    // Handle chapter reordering
    if (active.id.startsWith('chapter-') && over.id.startsWith('chapter-')) {
      const oldIndex = newChapters.findIndex(chapter => chapter.id === active.id);
      const newIndex = newChapters.findIndex(chapter => chapter.id === over.id);
      
      const reorderedChapters = arrayMove(newChapters, oldIndex, newIndex);
      const updatedChapters = reorderedChapters.map((chapter, index) => ({
        ...chapter,
        order: index + 1
      }));
      
      updateCurriculum({ chapters: updatedChapters });
      return;
    }

    // Handle lesson reordering within same chapter or between chapters
    if (active.id.startsWith('lesson-')) {
      // Find source chapter and lesson
      let sourceChapterIndex = -1;
      let sourceLessonIndex = -1;
      let sourceLesson: Lesson | null = null;

      for (let i = 0; i < newChapters.length; i++) {
        const lessonIndex = newChapters[i].lessons.findIndex(lesson => lesson.id === active.id);
        if (lessonIndex !== -1) {
          sourceChapterIndex = i;
          sourceLessonIndex = lessonIndex;
          sourceLesson = newChapters[i].lessons[lessonIndex];
          break;
        }
      }

      if (!sourceLesson) return;

      // Remove lesson from source
      newChapters[sourceChapterIndex].lessons.splice(sourceLessonIndex, 1);

      // Find target position
      if (over.id.startsWith('chapter-')) {
        // Dropped on chapter - add to end
        const targetChapterIndex = newChapters.findIndex(chapter => chapter.id === over.id);
        newChapters[targetChapterIndex].lessons.push({
          ...sourceLesson,
          order: newChapters[targetChapterIndex].lessons.length + 1
        });
      } else if (over.id.startsWith('lesson-')) {
        // Dropped on lesson - insert before target
        let targetChapterIndex = -1;
        let targetLessonIndex = -1;

        for (let i = 0; i < newChapters.length; i++) {
          const lessonIndex = newChapters[i].lessons.findIndex(lesson => lesson.id === over.id);
          if (lessonIndex !== -1) {
            targetChapterIndex = i;
            targetLessonIndex = lessonIndex;
            break;
          }
        }

        if (targetChapterIndex !== -1) {
          newChapters[targetChapterIndex].lessons.splice(targetLessonIndex, 0, sourceLesson);
          
          // Reorder lessons in target chapter
          newChapters[targetChapterIndex].lessons = newChapters[targetChapterIndex].lessons.map((lesson, index) => ({
            ...lesson,
            order: index + 1
          }));
        }
      }

      // Reorder lessons in source chapter if different from target
      newChapters[sourceChapterIndex].lessons = newChapters[sourceChapterIndex].lessons.map((lesson, index) => ({
        ...lesson,
        order: index + 1
      }));

      updateCurriculum({ chapters: newChapters });
    }
  }, [curriculum.chapters, updateCurriculum]);

  const toggleChapter = (chapterId: string) => {
    const newExpanded = new Set(expandedChapters);
    if (newExpanded.has(chapterId)) {
      newExpanded.delete(chapterId);
    } else {
      newExpanded.add(chapterId);
    }
    setExpandedChapters(newExpanded);
  };

  const addChapter = () => {
    const newChapter: Chapter = {
      id: `chapter-${Date.now()}`,
      title: 'New Chapter',
      description: 'Chapter description',
      lessons: [],
      order: curriculum.chapters.length + 1
    };
    
    const updatedChapters = [...curriculum.chapters, newChapter];
    updateCurriculum({ chapters: updatedChapters });
    setExpandedChapters(new Set([...expandedChapters, newChapter.id]));
  };

  const updateChapter = (chapterId: string, updates: Partial<Chapter>) => {
    const updatedChapters = curriculum.chapters.map(chapter =>
      chapter.id === chapterId ? { ...chapter, ...updates } : chapter
    );
    updateCurriculum({ chapters: updatedChapters });
  };

  const deleteChapter = (chapterId: string) => {
    const updatedChapters = curriculum.chapters.filter(chapter => chapter.id !== chapterId);
    updateCurriculum({ chapters: updatedChapters });
    const newExpanded = new Set(expandedChapters);
    newExpanded.delete(chapterId);
    setExpandedChapters(newExpanded);
  };

  const duplicateChapter = (chapterId: string) => {
    const chapterToDuplicate = curriculum.chapters.find(chapter => chapter.id === chapterId);
    if (!chapterToDuplicate) return;

    const duplicatedChapter: Chapter = {
      ...chapterToDuplicate,
      id: `chapter-${Date.now()}`,
      title: `${chapterToDuplicate.title} (Copy)`,
      lessons: chapterToDuplicate.lessons.map(lesson => ({
        ...lesson,
        id: `lesson-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      })),
      order: curriculum.chapters.length + 1
    };

    const updatedChapters = [...curriculum.chapters, duplicatedChapter];
    updateCurriculum({ chapters: updatedChapters });
  };

  const addLesson = (chapterId: string, lessonData: Partial<Lesson>) => {
    const newLesson: Lesson = {
      id: `lesson-${Date.now()}`,
      title: lessonData.title || 'New Lesson',
      description: lessonData.description || '',
      contentType: lessonData.contentType || 'VIDEO',
      duration: lessonData.contentType === 'VIDEO' ? '0:00' : undefined,
      isFreePreview: false,
      order: (curriculum.chapters.find(chapter => chapter.id === chapterId)?.lessons.length || 0) + 1
    };

    const updatedChapters = curriculum.chapters.map(chapter =>
      chapter.id === chapterId
        ? { ...chapter, lessons: [...chapter.lessons, newLesson] }
        : chapter
    );
    updateCurriculum({ chapters: updatedChapters });
  };

  const updateLesson = (chapterId: string, lessonId: string, updates: Partial<Lesson>) => {
    const updatedChapters = curriculum.chapters.map(chapter =>
      chapter.id === chapterId
        ? {
            ...chapter,
            lessons: chapter.lessons.map(lesson =>
              lesson.id === lessonId ? { ...lesson, ...updates } : lesson
            )
          }
        : chapter
    );
    updateCurriculum({ chapters: updatedChapters });
  };

  const deleteLesson = (chapterId: string, lessonId: string) => {
    const updatedChapters = curriculum.chapters.map(chapter =>
      chapter.id === chapterId
        ? {
            ...chapter,
            lessons: chapter.lessons.filter(lesson => lesson.id !== lessonId)
          }
        : chapter
    );
    updateCurriculum({ chapters: updatedChapters });
  };

  const getAllItems = () => {
    const items: string[] = [];
    curriculum.chapters.forEach(chapter => {
      items.push(chapter.id);
      chapter.lessons.forEach(lesson => {
        items.push(lesson.id);
      });
    });
    return items;
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-3">
          <FormSection
            title="Course Structure"
            description="Organize your course content into chapters and lessons. Drag and drop to reorder."
            icon={<LayoutList size={20} />}
          >
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            >
              <div className="space-y-6">
                {/* Add Chapter Button */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={addChapter}
                  className="w-full h-16 border-2 border-dashed hover:border-primary hover:bg-primary/5 transition-colors"
                >
                  <Plus size={20} className="mr-2" />
                  Add New Chapter
                </Button>

                {/* Chapters List */}
                <SortableContext items={getAllItems()} strategy={verticalListSortingStrategy}>
                  <div className="space-y-4">
                    {curriculum.chapters.map((chapter) => (
                      <ChapterCard
                        key={chapter.id}
                        chapter={chapter}
                        isExpanded={expandedChapters.has(chapter.id)}
                        onToggle={() => toggleChapter(chapter.id)}
                        onUpdate={(updates) => updateChapter(chapter.id, updates)}
                        onDelete={() => deleteChapter(chapter.id)}
                        onDuplicate={() => duplicateChapter(chapter.id)}
                        onAddLesson={(lessonData) => addLesson(chapter.id, lessonData)}
                        onUpdateLesson={(lessonId, updates) => updateLesson(chapter.id, lessonId, updates)}
                        onDeleteLesson={(lessonId) => deleteLesson(chapter.id, lessonId)}
                      />
                    ))}
                  </div>
                </SortableContext>

                <DragOverlay>
                  {activeId && draggedItem ? (
                    draggedItem.type === 'chapter' ? (
                      <div className="bg-card border border-primary rounded-lg p-4 shadow-lg opacity-90">
                        <h3 className="font-semibold text-foreground">{(draggedItem.item as Chapter).title}</h3>
                      </div>
                    ) : (
                      <div className="bg-card border border-primary rounded-lg p-3 shadow-lg opacity-90">
                        <span className="text-foreground">{(draggedItem.item as Lesson).title}</span>
                      </div>
                    )
                  ) : null}
                </DragOverlay>
              </div>
            </DndContext>

            {/* Empty State */}
            {curriculum.chapters.length === 0 && (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen size={32} className="text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  No chapters yet
                </h3>
                <p className="text-muted-foreground mb-6">
                  Start building your course by adding your first chapter.
                </p>
                <Button onClick={addChapter}>
                  <Plus size={16} className="mr-2" />
                  Add First Chapter
                </Button>
              </div>
            )}
          </FormSection>
        </div>

        {/* Sidebar - Course Outline Preview */}
        <div className="lg:col-span-1">
          <CourseOutlinePreview chapters={curriculum.chapters} />
        </div>
      </div>
    </div>
  );
};

export default CurriculumStep;
