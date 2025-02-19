import type { TCourse } from '@learnify/types';
import { create } from 'zustand';

interface LectureStoreState {
  activeLectureId: string;
  isNavigating: boolean;
  openSections: string[];
  courseSections: TCourse['sections'];
  completedLectures: string[];
  setActiveLecture: (lectureId: string) => void;
  setNavigating: (value: boolean) => void;
  setOpenSections: (sections: string[]) => void;
  addOpenSection: (sectionId: string) => void;
  setCourseSections: (sections: TCourse['sections']) => void;
  toggleLectureCompleted: (lectureId: string) => void;
}

export const useLectureStore = create<LectureStoreState>((set) => ({
  activeLectureId: '',
  isNavigating: false,
  openSections: [],
  courseSections: [],
  completedLectures: [],
  setActiveLecture: (lectureId) => set({ activeLectureId: lectureId }),
  setNavigating: (value) => set({ isNavigating: value }),
  setOpenSections: (sections) => set({ openSections: sections }),
  addOpenSection: (sectionId) =>
    set((state) => ({
      openSections: state.openSections.includes(sectionId)
        ? state.openSections
        : [...state.openSections, sectionId],
    })),
  setCourseSections: (sections) => set({ courseSections: sections }),
  toggleLectureCompleted: (lectureId) =>
    set((state) => ({
      completedLectures: state.completedLectures.includes(lectureId)
        ? state.completedLectures.filter((id) => id !== lectureId)
        : [...state.completedLectures, lectureId],
    })),
}));
