import { z } from 'zod';

export const ProfileEditSchema = z.object({
  firstName: z.string().min(1, { message: 'First name is required' }),
  lastName: z.string().min(1, { message: 'Last name is required' }),
  headline: z.string().optional(),
  bio: z.string().optional(),
  image: z
    .any()
    .optional()
    .refine(
      (file: FileList | undefined) => {
        if (!file || file.length === 0) return true;
        const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
        return validTypes.includes(file[0].type);
      },
      { message: 'Only JPEG or PNG images are accepted' }
    ),
});
