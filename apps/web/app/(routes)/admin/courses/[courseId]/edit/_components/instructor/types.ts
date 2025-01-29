import { z } from 'zod';

export interface InstructorSelectorProps {
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}

export const instructorFormSchema = z.object({
  instructorId: z.string(),
  bio: z
    .string()
    .min(50, 'Instructor bio must be at least 50 characters')
    .max(500, 'Instructor bio must not exceed 500 characters')
    .transform((val) => val.replace(/\s+/g, ' '))
    .nullable(),
  title: z
    .string()
    .min(3, 'Instructor title must be at least 3 characters')
    .max(100, 'Instructor title must not exceed 100 characters')
    .transform((val) => val.replace(/\s+/g, ' '))
    .nullable(),
  featured: z.boolean().default(false),
});

export type InstructorFormData = z.infer<typeof instructorFormSchema>;
