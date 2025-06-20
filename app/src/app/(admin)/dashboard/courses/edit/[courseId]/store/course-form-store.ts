import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

// ===================== INTERFACES =====================

export interface CourseBasicInfo {
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  language: string;
  category: string;
  tags: string[];
  learningObjectives: string[];
  prerequisites: string[];
  thumbnail?: File | null;
}

export interface PricingSettings {
  basePrice: number;
  currency: 'USD' | 'EUR' | 'GBP';
  isFree: boolean;
  hasSalePrice: boolean;
  salePrice?: number;
  saleEndDate?: string;
  saleEndTime?: string;
  enrollmentLimit?: number;
  estimatedDuration: number;
  durationUnit: 'hours' | 'days' | 'weeks' | 'months';
  isPublic: boolean;
  requiresPrerequisites: boolean;
  prerequisiteCourses: string[];
  enableCertificate: boolean;
  certificateTemplate: 'standard' | 'premium' | 'custom';
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  contentType: 'VIDEO' | 'DOCUMENT' | 'QUIZ' | 'ASSIGNMENT';
  duration?: string;
  isFreePreview: boolean;
  order: number;
  content?: {
    fileName?: string;
    fileSize?: string;
    fileType?: string;
    uploadDate?: string;
  };
}

export interface Chapter {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
  order: number;
}

export interface CurriculumStructure {
  chapters: Chapter[];
}

export interface CourseResource {
  id: string;
  name: string;
  type: string;
  size: string;
  uploadDate: string;
}

export interface ContentUpload {
  promoVideo?: File;
  promoVideoPreview?: string;
  resources: CourseResource[];
  lessonContents: Record<string, File>; // lessonId -> file
}

export interface InstructorDetails {
  primaryInstructor: string;
  collaborators: string[];
  instructorBio: string;
  credentials: string[];
  socialLinks: Record<string, string>;
}

export interface PublishSettings {
  publishDate?: string;
  publishTime?: string;
  schedulePublish: boolean;
  metaDescription: string;
  seoKeywords: string[];
  publishStatus: 'draft' | 'review' | 'published';
}

export interface WizardStep {
  id: number;
  key: string;
  label: string;
  description: string;
  path: string;
  icon: string;
  isCompleted: boolean;
  isValid: boolean;
}

// ===================== STORE INTERFACE =====================

interface CourseFormState {
  // Course ID
  courseId: string | null;
  
  // Form data
  courseInfo: CourseBasicInfo;
  pricing: PricingSettings;
  curriculum: CurriculumStructure;
  content: ContentUpload;
  instructor: InstructorDetails;
  publish: PublishSettings;
  
  // Navigation state
  currentStep: number;
  steps: WizardStep[];
  
  // Form state
  isDirty: boolean;
  isSaving: boolean;
  isLoading: boolean;
  lastSaved: Date | null;
  validationErrors: Record<string, string[]>;
  
  // Actions
  initializeCourse: (courseId: string) => void;
  updateCourseInfo: (data: Partial<CourseBasicInfo>) => void;
  updatePricing: (data: Partial<PricingSettings>) => void;
  updateCurriculum: (data: Partial<CurriculumStructure>) => void;
  updateContent: (data: Partial<ContentUpload>) => void;
  updateInstructor: (data: Partial<InstructorDetails>) => void;
  updatePublish: (data: Partial<PublishSettings>) => void;
  
  setCurrentStep: (step: number) => void;
  setStepCompleted: (stepId: number, completed: boolean) => void;
  setStepValid: (stepId: number, valid: boolean) => void;
  
  setIsDirty: (dirty: boolean) => void;
  setIsSaving: (saving: boolean) => void;
  setIsLoading: (loading: boolean) => void;
  setValidationErrors: (stepKey: string, errors: string[]) => void;
  
  saveDraft: () => Promise<void>;
  loadDraft: () => Promise<void>;
  publishCourse: () => Promise<void>;
  reset: () => void;
}

// ===================== DEFAULT VALUES =====================

const defaultCourseInfo: CourseBasicInfo = {
  title: '',
  slug: '',
  subtitle: '',
  description: '',
  level: 'beginner',
  language: 'en',
  category: '',
  tags: [],
  learningObjectives: [''],
  prerequisites: [''],
  thumbnail: null,
};

const defaultPricing: PricingSettings = {
  basePrice: 0,
  currency: 'USD',
  isFree: false,
  hasSalePrice: false,
  salePrice: 0,
  saleEndDate: '',
  saleEndTime: '',
  enrollmentLimit: 0,
  estimatedDuration: 1,
  durationUnit: 'hours',
  isPublic: true,
  requiresPrerequisites: false,
  prerequisiteCourses: [],
  enableCertificate: true,
  certificateTemplate: 'standard',
};

const defaultCurriculum: CurriculumStructure = {
  chapters: [],
};

const defaultContent: ContentUpload = {
  promoVideo: undefined,
  promoVideoPreview: undefined,
  resources: [],
  lessonContents: {},
};

const defaultInstructor: InstructorDetails = {
  primaryInstructor: '',
  collaborators: [],
  instructorBio: '',
  credentials: [],
  socialLinks: {},
};

const defaultPublish: PublishSettings = {
  publishDate: '',
  publishTime: '',
  schedulePublish: false,
  metaDescription: '',
  seoKeywords: [],
  publishStatus: 'draft',
};

const defaultSteps: WizardStep[] = [
  {
    id: 1,
    key: 'course-info',
    label: 'Course Info',
    description: 'Basic details and information',
    path: '?step=course-info',
    icon: 'FileText',
    isCompleted: false,
    isValid: false,
  },
  {
    id: 2,
    key: 'pricing',
    label: 'Pricing & Settings',
    description: 'Pricing and access control',
    path: '?step=pricing',
    icon: 'DollarSign',
    isCompleted: false,
    isValid: false,
  },
  {
    id: 3,
    key: 'curriculum',
    label: 'Curriculum',
    description: 'Course structure and lessons',
    path: '?step=curriculum',
    icon: 'LayoutList',
    isCompleted: false,
    isValid: false,
  },
  {
    id: 4,
    key: 'content',
    label: 'Content Upload',
    description: 'Upload videos and resources',
    path: '?step=content',
    icon: 'UploadCloud',
    isCompleted: false,
    isValid: false,
  },
  {
    id: 5,
    key: 'instructors',
    label: 'Instructors',
    description: 'Instructor details and bio',
    path: '?step=instructors',
    icon: 'Users',
    isCompleted: false,
    isValid: false,
  },
  {
    id: 6,
    key: 'review',
    label: 'Review & Publish',
    description: 'Final review and publishing',
    path: '?step=review',
    icon: 'CheckCircle',
    isCompleted: false,
    isValid: false,
  },
];

// ===================== STORE =====================

export const useCourseFormStore = create<CourseFormState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        courseId: null,
        courseInfo: defaultCourseInfo,
        pricing: defaultPricing,
        curriculum: defaultCurriculum,
        content: defaultContent,
        instructor: defaultInstructor,
        publish: defaultPublish,
        currentStep: 1,
        steps: defaultSteps,
        isDirty: false,
        isSaving: false,
        isLoading: false,
        lastSaved: null,
        validationErrors: {},

        // Actions
        initializeCourse: (courseId: string) => {
          set({ courseId, isLoading: true });
          // API call will be made here
          console.log(`🔄 API CALL: GET /api/courses/draft/${courseId}`);
          get().loadDraft();
        },

        updateCourseInfo: (data: Partial<CourseBasicInfo>) => {
          set((state) => ({
            courseInfo: { ...state.courseInfo, ...data },
            isDirty: true,
          }));
          
          // Auto-save after 2 seconds of inactivity
          setTimeout(() => {
            if (get().isDirty) {
              console.log(`🔄 API CALL: PATCH /api/courses/draft/${get().courseId}/step/course-info`);
              get().saveDraft();
            }
          }, 2000);
        },

        updatePricing: (data: Partial<PricingSettings>) => {
          set((state) => ({
            pricing: { ...state.pricing, ...data },
            isDirty: true,
          }));
          
          setTimeout(() => {
            if (get().isDirty) {
              console.log(`🔄 API CALL: PATCH /api/courses/draft/${get().courseId}/step/pricing`);
              get().saveDraft();
            }
          }, 2000);
        },

        updateCurriculum: (data: Partial<CurriculumStructure>) => {
          set((state) => ({
            curriculum: { ...state.curriculum, ...data },
            isDirty: true,
          }));
          
          setTimeout(() => {
            if (get().isDirty) {
              console.log(`🔄 API CALL: PATCH /api/courses/draft/${get().courseId}/step/curriculum`);
              get().saveDraft();
            }
          }, 2000);
        },

        updateContent: (data: Partial<ContentUpload>) => {
          set((state) => ({
            content: { ...state.content, ...data },
            isDirty: true,
          }));
          
          setTimeout(() => {
            if (get().isDirty) {
              console.log(`🔄 API CALL: PATCH /api/courses/draft/${get().courseId}/step/content`);
              get().saveDraft();
            }
          }, 2000);
        },

        updateInstructor: (data: Partial<InstructorDetails>) => {
          set((state) => ({
            instructor: { ...state.instructor, ...data },
            isDirty: true,
          }));
          
          setTimeout(() => {
            if (get().isDirty) {
              console.log(`🔄 API CALL: PATCH /api/courses/draft/${get().courseId}/step/instructors`);
              get().saveDraft();
            }
          }, 2000);
        },

        updatePublish: (data: Partial<PublishSettings>) => {
          set((state) => ({
            publish: { ...state.publish, ...data },
            isDirty: true,
          }));
        },

        setCurrentStep: (step: number) => {
          set({ currentStep: step });
        },

        setStepCompleted: (stepId: number, completed: boolean) => {
          set((state) => ({
            steps: state.steps.map((step) =>
              step.id === stepId ? { ...step, isCompleted: completed } : step
            ),
          }));
        },

        setStepValid: (stepId: number, valid: boolean) => {
          set((state) => ({
            steps: state.steps.map((step) =>
              step.id === stepId ? { ...step, isValid: valid } : step
            ),
          }));
        },

        setIsDirty: (dirty: boolean) => set({ isDirty: dirty }),
        setIsSaving: (saving: boolean) => set({ isSaving: saving }),
        setIsLoading: (loading: boolean) => set({ isLoading: loading }),

        setValidationErrors: (stepKey: string, errors: string[]) => {
          set((state) => ({
            validationErrors: {
              ...state.validationErrors,
              [stepKey]: errors,
            },
          }));
        },

        saveDraft: async () => {
          const state = get();
          set({ isSaving: true });
          
          try {
            // Mock API call - replace with actual implementation
            console.log('💾 Saving draft...', {
              courseId: state.courseId,
              data: {
                courseInfo: state.courseInfo,
                pricing: state.pricing,
                curriculum: state.curriculum,
                content: state.content,
                instructor: state.instructor,
                publish: state.publish,
              },
            });
            
            await new Promise((resolve) => setTimeout(resolve, 1000));
            
            set({
              isDirty: false,
              isSaving: false,
              lastSaved: new Date(),
            });
          } catch (error) {
            console.error('Failed to save draft:', error);
            set({ isSaving: false });
          }
        },

        loadDraft: async () => {
          const state = get();
          set({ isLoading: true });
          
          try {
            // Mock API call - replace with actual implementation
            console.log(`📥 Loading draft for course: ${state.courseId}`);
            
            await new Promise((resolve) => setTimeout(resolve, 1000));
            
            // Mock loaded data - in real implementation, this would come from API
            set({
              isLoading: false,
              lastSaved: new Date(),
            });
          } catch (error) {
            console.error('Failed to load draft:', error);
            set({ isLoading: false });
          }
        },

        publishCourse: async () => {
          const state = get();
          set({ isSaving: true });
          
          try {
            console.log(`🚀 API CALL: POST /api/courses/publish/${state.courseId}`);
            
            await new Promise((resolve) => setTimeout(resolve, 2000));
            
            set({
              isSaving: false,
              publish: { ...state.publish, publishStatus: 'published' },
            });
          } catch (error) {
            console.error('Failed to publish course:', error);
            set({ isSaving: false });
          }
        },

        reset: () => {
          set({
            courseId: null,
            courseInfo: defaultCourseInfo,
            pricing: defaultPricing,
            curriculum: defaultCurriculum,
            content: defaultContent,
            instructor: defaultInstructor,
            publish: defaultPublish,
            currentStep: 1,
            steps: defaultSteps,
            isDirty: false,
            isSaving: false,
            isLoading: false,
            lastSaved: null,
            validationErrors: {},
          });
        },
      }),
      {
        name: 'course-form-store',
        partialize: (state) => ({
          courseId: state.courseId,
          courseInfo: state.courseInfo,
          pricing: state.pricing,
          curriculum: state.curriculum,
          content: state.content,
          instructor: state.instructor,
          publish: state.publish,
          currentStep: state.currentStep,
        }),
      }
    ),
    { name: 'course-form-store' }
  )
); 