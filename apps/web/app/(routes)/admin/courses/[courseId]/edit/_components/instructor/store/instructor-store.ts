import { updateCourseInstructors } from '@/app/(server)/actions/course/admin';
import { getInstructorProfile } from '@/app/(server)/actions/users';
import { toast } from '@learnify/design-system/components/ui/sonner';
import type { Instructor, InstructorSearchResult } from '@learnify/types';
import { create } from 'zustand';

interface InstructorStore {
  instructors: Instructor[];
  loading: Record<string, boolean>;
  error: Record<string, string | null>;
  profiles: Record<string, InstructorSearchResult>;

  // Actions
  setInstructors: (instructors: Instructor[]) => void;
  addInstructor: (instructor: Instructor) => void;
  updateInstructor: (
    instructorId: string,
    updates: Partial<Instructor>
  ) => void;
  removeInstructor: (instructorId: string) => void;
  setProfile: (instructorId: string, profile: InstructorSearchResult) => void;
  loadInstructorProfile: (instructorId: string) => Promise<void>;

  // Async Actions
  saveInstructors: (courseId: string) => Promise<void>;
}

export const useInstructorStore = create<InstructorStore>((set, get) => ({
  instructors: [],
  loading: {},
  error: {},
  profiles: {},

  setInstructors: (instructors) => {
    set({ instructors });
    // Load profiles for all instructors
    instructors.forEach((instructor) => {
      if (!get().profiles[instructor.instructorId]) {
        get().loadInstructorProfile(instructor.instructorId);
      }
    });
  },

  addInstructor: (instructor) => {
    set((state) => ({
      instructors: [...state.instructors, instructor],
    }));
    // Load profile for new instructor
    if (!get().profiles[instructor.instructorId]) {
      get().loadInstructorProfile(instructor.instructorId);
    }
  },

  updateInstructor: (instructorId, updates) =>
    set((state) => ({
      instructors: state.instructors.map((inst) =>
        inst.instructorId === instructorId ? { ...inst, ...updates } : inst
      ),
    })),

  removeInstructor: (instructorId) =>
    set((state) => ({
      instructors: state.instructors.filter(
        (inst) => inst.instructorId !== instructorId
      ),
    })),

  setProfile: (instructorId, profile) =>
    set((state) => ({
      profiles: { ...state.profiles, [instructorId]: profile },
    })),

  loadInstructorProfile: async (instructorId: string) => {
    if (!instructorId || get().loading[instructorId]) return;

    set((state) => ({
      loading: { ...state.loading, [instructorId]: true },
      error: { ...state.error, [instructorId]: null },
    }));

    try {
      const response = await getInstructorProfile(instructorId);

      if (response.success && response.data) {
        set((state) => ({
          profiles: {
            ...state.profiles,
            [instructorId]: response.data as InstructorSearchResult,
          },
        }));
      } else {
        set((state) => ({
          error: {
            ...state.error,
            [instructorId]:
              response.error?.message || 'Failed to load instructor',
          },
        }));
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Error loading instructor:', error);
      set((state) => ({
        error: {
          ...state.error,
          [instructorId]: 'An unexpected error occurred',
        },
      }));
    } finally {
      set((state) => ({
        loading: { ...state.loading, [instructorId]: false },
      }));
    }
  },

  saveInstructors: async (courseId) => {
    set({ loading: { save: true }, error: {} });

    try {
      const response = await updateCourseInstructors(
        courseId,
        get().instructors
      );

      if (!response.success) {
        throw new Error(
          response.error?.message || 'Failed to update instructors'
        );
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An error occurred';
      set((state) => ({
        error: { ...state.error, save: message },
      }));
      toast(error instanceof Error ? error.message : 'An error occurred');
    } finally {
      set((state) => ({
        loading: { ...state.loading, save: false },
      }));
    }
  },
}));
