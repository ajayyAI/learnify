import * as z from 'zod';

// ===================== BASE SCHEMAS =====================

// Simplified lesson schema
export const lessonSchema = z.object({
  id: z.string().optional(), // Optional for new lessons
  title: z.string().min(1, 'Lesson title is required'),
  description: z.string().default(''),
  contentType: z.enum(['VIDEO', 'DOCUMENT', 'QUIZ', 'ASSIGNMENT']),
  duration: z.string().optional(),
  isFreePreview: z.boolean().default(false),
  order: z.number(),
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

// Course info schema
export const courseInfoSchema = z.object({
  title: z.string().min(10, 'Title must be at least 10 characters').max(100),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .regex(
      /^[a-z0-9-]+$/,
      'Slug can only contain lowercase letters, numbers, and hyphens'
    ),
  subtitle: z.string().min(1, 'Subtitle is required').max(120),
  description: z
    .string()
    .min(100, 'Description must be at least 100 characters'),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  language: z.string().min(1, 'Please select a language'),
  category: z.string().min(1, 'Please select a category'),
  tags: z.array(z.string()).max(10, 'You can add up to 10 tags').default([]),
  learningObjectives: z
    .array(z.string())
    .transform((objectives) => objectives.filter((obj) => obj.trim() !== ''))
    .refine((objectives) => objectives.length >= 3, {
      message:
        'At least 3 learning objectives are required for industry standards',
    })
    .refine((objectives) => objectives.length <= 8, {
      message: 'Maximum 8 learning objectives allowed',
    })
    .refine((objectives) => objectives.every((obj) => obj.length >= 10), {
      message: 'Each learning objective must be at least 10 characters',
    })
    .refine((objectives) => objectives.every((obj) => obj.length <= 200), {
      message: 'Learning objectives cannot exceed 200 characters',
    }),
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
  thumbnail: z.any().optional(),
  promoVideo: z.any().optional(),
  promoVideoPreview: z.string().optional(),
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
  enrollmentLimit: z.coerce.number().optional(),
  estimatedDuration: z.coerce.number().min(1, 'Duration is required'),
  durationUnit: z.enum(['hours', 'days', 'weeks', 'months']).default('hours'),
  isPublic: z.boolean().default(true),
  enableCertificate: z.boolean().default(false),
});

export type Pricing = z.infer<typeof pricingSchema>;

// Curriculum schema
export const curriculumSchema = z.object({
  chapters: z
    .array(chapterSchema)
    .min(1, 'The course must have at least one chapter.'),
});

export type Curriculum = z.infer<typeof curriculumSchema>;

// Lesson resource schema
const lessonResourceSchema = z
  .object({
    type: z.enum(['INTERNAL', 'EXTERNAL']).default('INTERNAL'),
    title: z.string().min(1, 'Resource title is required'),
    file: z.any().optional(),
    url: z.string().url().optional(),
  })
  .refine(
    (data) => {
      if (data.type === 'INTERNAL') {
        return data.file !== null && data.file !== undefined;
      } else {
        return data.url && data.url.trim() !== '';
      }
    },
    {
      message: 'Please provide either a file or URL based on the resource type',
    }
  );

// Content upload schema
export const contentUploadSchema = z.object({
  resources: z.array(z.any()).default([]),
  lessonContents: z.record(z.any()).default({}),
  lessonResources: z.record(z.array(lessonResourceSchema)).default({}),
});

export type ContentUpload = z.infer<typeof contentUploadSchema>;

// Instructor schema - updated to work with the actual instructor management functionality
export const instructorSchema = z.object({
  // This will hold the course instructors data that gets managed via the UI
  instructors: z
    .array(
      z.object({
        instructorId: z.string(),
        status: z.enum(['INVITED', 'ACCEPTED', 'DECLINED', 'REMOVED']),
        acceptedAt: z.string().optional().nullable(),
        isFeatured: z.boolean().optional(),
        displayOrder: z.number().optional(),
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
  metaDescription: z
    .string()
    .max(160, 'Meta description cannot exceed 160 characters')
    .default(''),
  seoKeywords: z.array(z.string()).default([]),
  publishStatus: z.enum(['draft', 'review', 'published']).default('draft'),
  acceptTerms: z.boolean().default(false),
});

export type Publish = z.infer<typeof publishSchema>;

// ===================== MAIN SCHEMA =====================

// Main course form schema - composed from step schemas
export const courseFormSchema = z.object({
  courseInfo: courseInfoSchema,
  pricing: pricingSchema,
  curriculum: curriculumSchema,
  content: contentUploadSchema,
  instructor: instructorSchema,
  publish: publishSchema,
});

// Export the inferred type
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
    case 'content-upload':
      return z.object({ content: contentUploadSchema });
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
    level: 'beginner',
    language: 'en',
    category: '',
    tags: [],
    learningObjectives: ['', '', ''],
    prerequisites: [],
    thumbnail: undefined,
    promoVideo: undefined,
    promoVideoPreview: undefined,
  },
  pricing: {
    basePrice: 0,
    currency: 'INR',
    isFree: true,
    hasSalePrice: false,
    salePrice: undefined,
    saleEndDate: undefined,
    saleEndTime: undefined,
    enrollmentLimit: undefined,
    estimatedDuration: 1,
    durationUnit: 'hours',
    isPublic: true,
    enableCertificate: false,
  },
  curriculum: {
    chapters: [],
  },
  content: {
    resources: [],
    lessonContents: {},
    lessonResources: {},
  },
  instructor: {
    instructors: [],
  },
  publish: {
    publishDate: undefined,
    publishTime: undefined,
    schedulePublish: false,
    metaDescription: '',
    seoKeywords: [],
    publishStatus: 'draft',
    acceptTerms: false,
  },
});
