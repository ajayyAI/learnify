import { create } from 'zustand';

interface LectureState {
  openSections: string[];
  setOpenSections: (sections: string[]) => void;
}

export const useLectureStore = create<LectureState>((set) => ({
  openSections: [],
  setOpenSections: (sections) => set({ openSections: sections }),
}));
