import * as z from 'zod';

// ===================== RESOURCE SCHEMA =====================

// Lesson resource schema - cleaned up
export const lessonResourceSchema = z
  .object({
    id: z.string().optional(), // For existing resources
    type: z.enum(['INTERNAL', 'EXTERNAL']).default('EXTERNAL'),
    title: z.string().min(1, 'Resource title is required'),
    assetId: z.string().optional(), // Reference to uploaded asset
    externalUrl: z.string().optional(),
    // Asset information (for internal resources)
    asset: z
      .object({
        id: z.string(),
        fileName: z.string(),
        mimeType: z.string(),
        objectKey: z.string(),
        status: z.enum(['PENDING', 'PROCESSING', 'READY', 'FAILED']),
      })
      .optional(),
  })
  .refine(
    (data) => {
      // For saved resources, apply validation
      if (data.id) {
        if (data.type === 'INTERNAL') {
          return Boolean(data.assetId);
        }
        if (data.type === 'EXTERNAL') {
          return Boolean(data.externalUrl && data.externalUrl.trim() !== '');
        }
      }
      return true; // Allow incomplete resources during editing
    },
    {
      message:
        'Please provide either an asset reference or URL based on the resource type',
    }
  );

export type LessonResource = z.infer<typeof lessonResourceSchema>;

// ===================== LESSON CONTENT SCHEMAS =====================

// Video lesson content schema
export const videoLessonContentSchema = z.object({
  mediaAssetId: z.string().optional(), // Reference to video asset
  muxAssetId: z.string().optional(), // Mux asset ID (from asset service)
  muxPlaybackId: z.string().optional(), // Mux playback ID
  duration: z.number().optional(), // Duration in seconds
  thumbnailAssetId: z.string().optional(), // Reference to thumbnail asset
  processingStatus: z
    .enum(['PENDING', 'PROCESSING', 'READY', 'FAILED'])
    .optional(),
  videoPlaybackData: z
    .object({
      playbackId: z.string(),
      streamingUrl: z.string().optional(),
      hlsUrl: z.string().optional(),
      mp4Url: z.string().optional(),
      thumbnailUrl: z.string().optional(),
      tokens: z
        .object({
          playback: z.object({ token: z.string() }),
          thumbnail: z.object({ token: z.string() }),
        })
        .optional(),
    })
    .optional(),
});

export type VideoLessonContent = z.infer<typeof videoLessonContentSchema>;

// Document lesson content schema
export const documentLessonContentSchema = z.object({
  body: z.string().optional().default(''), // Rich text content
  wordCount: z.number().optional(),
  estimatedReadTime: z.number().optional(), // Minutes
  format: z.string().optional().default('html'),
});

export type DocumentLessonContent = z.infer<typeof documentLessonContentSchema>;

// ===================== BASE SCHEMAS =====================

// Enhanced lesson schema with content based on type
export const lessonSchema = z.object({
  id: z.string().optional(), // Optional for new lessons
  title: z.string().min(1, 'Lesson title is required'),
  description: z.string().default(''),
  contentType: z.enum(['VIDEO', 'DOCUMENT']),
  duration: z.string().optional(), // Display duration (e.g., "10 min")
  isFreePreview: z.boolean().default(false),
  order: z.number(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),

  // Content based on lesson type
  content: z
    .discriminatedUnion('contentType', [
      z.object({
        contentType: z.literal('VIDEO'),
        ...videoLessonContentSchema.shape,
      }),
      z.object({
        contentType: z.literal('DOCUMENT'),
        ...documentLessonContentSchema.shape,
      }),
    ])
    .optional(),

  resources: z.array(lessonResourceSchema).default([]),
  _count: z.object({ progress: z.number() }).optional(),
});

export type Lesson = z.infer<typeof lessonSchema>;

// Simplified chapter schema
export const chapterSchema = z.object({
  id: z.string().optional(), // Optional for new chapters
  title: z.string().min(1, 'Chapter title is required'),
  description: z.string().default(''),
  lessons: z.array(lessonSchema).default([]),
  order: z.number(),
});

export type Chapter = z.infer<typeof chapterSchema>;

// ===================== STEP SCHEMAS =====================

// Course info schema - aligned with server UpdateCourseDto
export const courseInfoSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .regex(
      /^[a-z0-9-]+$/,
      'Slug can only contain lowercase letters, numbers, and hyphens'
    ),
  subtitle: z.string().min(1, 'Subtitle is required').max(200),
  description: z
    .string()
    .min(100, 'Description must be at least 100 characters'),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS']),
  language: z.string().min(1, 'Please select a language'),
  category: z.string().min(1, 'Please select a category'),
  tags: z.array(z.string()).max(10, 'You can add up to 10 tags').default([]),
  learningObjectives: z
    .array(z.string())
    .refine(
      (objectives) =>
        objectives.every((obj) => obj.trim() === '' || obj.length >= 10),
      {
        message: 'Each objective must be at least 10 characters.',
        path: ['learningObjectives'],
      }
    )
    .refine(
      (objectives) =>
        objectives.every((obj) => obj.trim() === '' || obj.length <= 200),
      {
        message: 'Objectives cannot exceed 200 characters.',
        path: ['learningObjectives'],
      }
    )
    .refine(
      (objectives) => {
        const filled = objectives.filter((o) => o.trim() !== '');
        return filled.length >= 3;
      },
      {
        message: 'At least 3 learning objectives are required.',
        path: ['learningObjectives'],
      }
    )
    .refine(
      (objectives) => {
        const filled = objectives.filter((o) => o.trim() !== '');
        return filled.length <= 8;
      },
      {
        message: 'Maximum 8 learning objectives are allowed.',
        path: ['learningObjectives'],
      }
    ),
  prerequisites: z
    .array(z.string())
    .transform((prereqs) => prereqs.filter((req) => req.trim() !== ''))
    .refine((prereqs) => prereqs.length <= 6, {
      message: 'Maximum 6 prerequisites allowed',
    })
    .refine((prereqs) => prereqs.every((req) => req.length >= 5), {
      message: 'Each prerequisite must be at least 5 characters',
    })
    .refine((prereqs) => prereqs.every((req) => req.length <= 150), {
      message: 'Prerequisites cannot exceed 150 characters',
    })
    .default([]),
  thumbnail: z
    .union([
      z.instanceof(File), // New file selected
      z
        .string()
        .url(), // Existing URL
      z.object({ id: z.string(), url: z.string().optional() }), // Asset reference
      z.null(),
    ])
    .optional(),
  promoVideo: z
    .union([
      z.instanceof(File), // New file selected
      z
        .string()
        .url(), // Existing URL
      z.object({
        id: z.string(),
        url: z.string().optional(),
        muxPlaybackId: z.string().optional(),
        status: z.enum(['PENDING', 'PROCESSING', 'READY', 'FAILED']).optional(),
      }), // Asset reference with Mux data and status
      z.null(),
    ])
    .optional(),
});

export type CourseInfo = z.infer<typeof courseInfoSchema>;

// Pricing schema
export const pricingSchema = z.object({
  basePrice: z.coerce.number().min(0, 'Price must be a positive number'),
  currency: z.enum(['USD', 'EUR', 'GBP', 'INR']).default('INR'),
  isFree: z.boolean().default(true),
  hasSalePrice: z.boolean().default(false),
  salePrice: z.coerce.number().optional(),
  saleEndDate: z.string().optional(),
  saleEndTime: z.string().optional(),
  estimatedDuration: z.coerce.number().min(1, 'Duration is required'),
  durationUnit: z.enum(['hours', 'days', 'weeks', 'months']).default('hours'),
});

export type Pricing = z.infer<typeof pricingSchema>;

// Curriculum schema
export const curriculumSchema = z.object({
  chapters: z
    .array(chapterSchema)
    .min(1, 'The course must have at least one chapter.'),
});

export type Curriculum = z.infer<typeof curriculumSchema>;

// Instructor schema
export const instructorSchema = z.object({
  instructors: z
    .array(
      z.object({
        instructorId: z.string(),
        status: z.enum(['INVITED', 'ACCEPTED', 'DECLINED', 'REMOVED']),
        role: z
          .enum(['LEAD', 'CO_INSTRUCTOR', 'TEACHING_ASSISTANT'])
          .default('CO_INSTRUCTOR'),
        acceptedAt: z.string().optional().nullable(),
        isFeatured: z.boolean().optional().default(false),
        canEdit: z.boolean().optional().default(false),
        canManageQA: z.boolean().optional().default(false),
        displayOrder: z.number().optional().default(0),
        instructor: z.object({
          id: z.string(),
          name: z.string(),
          email: z.string(),
          image: z.string().optional().nullable(),
          bio: z.string().optional().nullable(),
          headline: z.string().optional().nullable(),
          socialLinks: z.record(z.string()).optional(),
          website: z.string().optional().nullable(),
        }),
      })
    )
    .default([]),
});

export type Instructor = z.infer<typeof instructorSchema>;

// Publish schema
export const publishSchema = z.object({
  publishDate: z.string().optional(),
  publishTime: z.string().optional(),
  schedulePublish: z.boolean().default(false),
  publishStatus: z.enum(['draft', 'review', 'published']).default('draft'),
});

export type Publish = z.infer<typeof publishSchema>;

// ===================== MAIN SCHEMA =====================

export const courseFormSchema = z.object({
  courseInfo: courseInfoSchema,
  pricing: pricingSchema,
  curriculum: curriculumSchema,
  instructor: instructorSchema,
  publish: publishSchema,
});

export type CourseFormData = z.infer<typeof courseFormSchema>;

// ===================== STEP VALIDATION HELPERS =====================

export const getStepSchema = (step: string) => {
  switch (step) {
    case 'course-info':
      return z.object({ courseInfo: courseInfoSchema });
    case 'pricing-access':
      return z.object({ pricing: pricingSchema });
    case 'curriculum-structure':
      return z.object({ curriculum: curriculumSchema });
    case 'instructor-details':
      return z.object({ instructor: instructorSchema });
    case 'final-review':
      return z.object({ publish: publishSchema });
    default:
      return courseFormSchema;
  }
};

// ===================== DEFAULT VALUES =====================

export const getDefaultCourseFormValues = (): CourseFormData => ({
  courseInfo: {
    title: '',
    slug: '',
    subtitle: '',
    description: '',
    level: 'BEGINNER',
    language: 'en',
    category: '',
    tags: [],
    learningObjectives: ['', '', ''],
    prerequisites: [],
    thumbnail: undefined,
    promoVideo: undefined,
  },
  pricing: {
    basePrice: 0,
    currency: 'INR',
    isFree: true,
    hasSalePrice: false,
    salePrice: undefined,
    saleEndDate: undefined,
    saleEndTime: undefined,
    estimatedDuration: 1,
    durationUnit: 'hours',
  },
  curriculum: {
    chapters: [],
  },
  instructor: {
    instructors: [],
  },
  publish: {
    publishDate: undefined,
    publishTime: undefined,
    schedulePublish: false,
    publishStatus: 'draft',
  },
});
