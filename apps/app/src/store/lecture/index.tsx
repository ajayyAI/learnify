import { create } from 'zustand';

interface LectureStoreState {
  activeLectureId: string;
  isNavigating: boolean;
  openSections: string[];
  setActiveLecture: (lectureId: string) => void;
  setNavigating: (value: boolean) => void;
  setOpenSections: (sections: string[]) => void;
  addOpenSection: (sectionId: string) => void;
}

export const useLectureStore = create<LectureStoreState>((set) => ({
  activeLectureId: '',
  isNavigating: false,
  openSections: [],
  setActiveLecture: (lectureId) => set({ activeLectureId: lectureId }),
  setNavigating: (value) => set({ isNavigating: value }),
  setOpenSections: (sections) => set({ openSections: sections }),
  addOpenSection: (sectionId) =>
    set((state) => ({
      openSections: state.openSections.includes(sectionId)
        ? state.openSections
        : [...state.openSections, sectionId],
    })),
}));
