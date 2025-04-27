import { create } from 'zustand';

interface LectureState {
  openSections: string[];
  setOpenSections: (sections: string[]) => void;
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
  // Fullscreen state management
  isFullscreen: false,
  toggleFullscreen: () =>
    set((state) => ({ isFullscreen: !state.isFullscreen })),
  setFullscreen: (value) => set({ isFullscreen: value }),
}));
