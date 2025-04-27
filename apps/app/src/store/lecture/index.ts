import { create } from 'zustand';

interface LectureState {
  openSections: string[];
  setOpenSections: (sections: string[]) => void;
  pendingLessonProgress: string[];
  optimisticProgress: Record<string, boolean>;
  startLessonProgress: (lessonId: string) => void;
  finishLessonProgress: (lessonId: string) => void;
  /** Apply optimistic completion override */
  setOptimisticProgress: (lessonId: string, value: boolean) => void;
  /** Remove optimistic completion override */
  clearOptimisticProgress: (lessonId: string) => void;
  /** Fullscreen state */
  isFullscreen: boolean;
  /** Toggle fullscreen state */
  toggleFullscreen: () => void;
  /** Set fullscreen state explicitly */
  setFullscreen: (value: boolean) => void;
}

export const useLectureStore = create<LectureState>((set) => ({
  openSections: [],
  setOpenSections: (sections) => set({ openSections: sections }),
  pendingLessonProgress: [],
  optimisticProgress: {},
  startLessonProgress: (lessonId) =>
    set((state) => ({
      pendingLessonProgress: state.pendingLessonProgress.includes(lessonId)
        ? state.pendingLessonProgress
        : [...state.pendingLessonProgress, lessonId],
    })),
  finishLessonProgress: (lessonId) =>
    set((state) => ({
      pendingLessonProgress: state.pendingLessonProgress.filter(
        (id) => id !== lessonId
      ),
    })),
  setOptimisticProgress: (lessonId, value) =>
    set((state) => ({
      optimisticProgress: { ...state.optimisticProgress, [lessonId]: value },
    })),
  clearOptimisticProgress: (lessonId) =>
    set((state) => {
      const { [lessonId]: _, ...rest } = state.optimisticProgress;
      return { optimisticProgress: rest };
    }),
  // Fullscreen state management
  isFullscreen: false,
  toggleFullscreen: () =>
    set((state) => ({ isFullscreen: !state.isFullscreen })),
  setFullscreen: (value) => set({ isFullscreen: value }),
}));
