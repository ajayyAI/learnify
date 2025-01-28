import { FileUpload } from '@/components/upload';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from '@learnify/design-system/components/ui/form';
import { FILE_VALIDATION_RULES } from '@learnify/types';
import type { Control, UseFormSetValue } from 'react-hook-form';
import type { EditCourseFormValues } from '../schema';

export interface MediaProps {
  control: Control<EditCourseFormValues>;
  setValue: UseFormSetValue<EditCourseFormValues>;
}

export function Media({ control, setValue }: MediaProps) {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <FormField
        control={control}
        name="thumbnailId"
        render={({ field }) => (
          <FormItem className="space-y-4">
            <FormLabel className="flex items-center gap-2">
              Course Thumbnail
              <span className="text-muted-foreground text-xs">
                (Max{' '}
                {FILE_VALIDATION_RULES.COURSE_THUMBNAIL.maxSize / (1024 * 1024)}
                MB)
              </span>
            </FormLabel>
            <FormControl>
              <FileUpload
                type="image"
                purpose="COURSE_THUMBNAIL"
                validationRules={FILE_VALIDATION_RULES.COURSE_THUMBNAIL}
                onUploadComplete={(assetId) => {
                  setValue('thumbnailId', assetId, { shouldValidate: true });
                }}
                onUploadError={() => {
                  setValue('thumbnailId', '', { shouldValidate: true });
                }}
                assetId={field.value || undefined}
              />
            </FormControl>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="previewVideoId"
        render={({ field }) => (
          <FormItem className="space-y-4">
            <FormLabel className="flex items-center gap-2">
              Preview Video
              <span className="text-muted-foreground text-xs">
                (Max{' '}
                {FILE_VALIDATION_RULES.COURSE_PREVIEW.maxSize / (1024 * 1024)}
                MB)
              </span>
            </FormLabel>
            <FormControl>
              <FileUpload
                type="video"
                purpose="COURSE_PREVIEW"
                validationRules={FILE_VALIDATION_RULES.COURSE_PREVIEW}
                onUploadComplete={(assetId) => {
                  setValue('previewVideoId', assetId, { shouldValidate: true });
                }}
                onUploadError={() => {
                  setValue('previewVideoId', '', { shouldValidate: true });
                }}
                assetId={field.value || undefined}
              />
            </FormControl>
          </FormItem>
        )}
      />
    </div>
  );
}
