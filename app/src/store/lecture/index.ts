import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface LectureUIState {
  // UI state
  isFullscreen: boolean;
  isSidebarOpen: boolean;
  openSections: string[];

  // Actions
  setFullscreen: (value: boolean) => void;
  toggleFullscreen: () => void;
  setSidebarOpen: (value: boolean) => void;
  toggleSidebar: () => void;
  setOpenSections: (sections: string[]) => void;
}

export const useLectureUIStore = create<LectureUIState>()(
  persist(
    (set) => ({
      isFullscreen: false,
      isSidebarOpen: false,
      openSections: [],

      setFullscreen: (value) => set({ isFullscreen: value }),
      toggleFullscreen: () =>
        set((state) => ({ isFullscreen: !state.isFullscreen })),
      setSidebarOpen: (value) => set({ isSidebarOpen: value }),
      toggleSidebar: () =>
        set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      setOpenSections: (sections) => set({ openSections: sections }),
    }),
    {
      name: 'lecture-ui-state',
      partialize: (state) => ({ openSections: state.openSections }),
    }
  )
);
