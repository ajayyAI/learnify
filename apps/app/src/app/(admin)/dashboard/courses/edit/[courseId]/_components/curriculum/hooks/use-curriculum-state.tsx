import { useState } from 'react';
import type { LessonState } from '../types';

export function useCurriculumUIState() {
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [lessonStates, setLessonStates] = useState<Record<string, LessonState>>(
    {}
  );
  const [expandedLessonIds, setExpandedLessonIds] = useState<Set<string>>(
    new Set()
  );

  const setLessonState = (lessonId: string, state: LessonState) => {
    setLessonStates((prev) => ({ ...prev, [lessonId]: state }));
  };

  const toggleLessonExpand = (lessonId: string) => {
    setExpandedLessonIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(lessonId)) {
        newSet.delete(lessonId);
      } else {
        newSet.add(lessonId);
      }
      return newSet;
    });
  };

  return {
    editingChapterId,
    setEditingChapterId,
    lessonStates,
    setLessonState,
    expandedLessonIds,
    toggleLessonExpand,
  };
}
