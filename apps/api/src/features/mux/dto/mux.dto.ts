import { createZodDto } from "nestjs-zod";
import { z } from "zod";

export const MuxWebhookSchema = z.object({
  type: z.string({
    description: "The type of event",
    required_error: "Event type is required",
  }),
  id: z.string({
    description: "Unique identifier for the webhook event",
    required_error: "Event ID is required",
  }),
  created_at: z.string().datetime().optional(),
  object: z.literal("event"),
  data: z.object({
    id: z.string(),
    passthrough: z
      .string({
        description: "Contains our asset ID",
      })
      .optional(),
    playback_ids: z
      .array(
        z.object({
          id: z.string(),
          policy: z.string().optional(),
        }),
      )
      .optional(),
    status: z.string().optional(),
    duration: z.number().optional(),
    aspect_ratio: z.string().optional(),
    max_stored_resolution: z.string().optional(),
    max_stored_frame_rate: z.number().optional(),
    errors: z
      .array(
        z.object({
          type: z.string(),
          message: z.string(),
        }),
      )
      .optional(),
    messages: z.array(z.string()).optional(),
    tracks: z
      .array(
        z.object({
          id: z.string(),
          type: z.string(),
          duration: z.number().optional(),
          max_width: z.number().optional(),
          max_height: z.number().optional(),
          max_frame_rate: z.number().optional(),
        }),
      )
      .optional(),
    metadata: z.record(z.string(), z.any()).optional(),

    video_quality: z.string().optional(),
    upload_id: z.string().optional(),
    resolution_tier: z.string().optional(),
    progress: z
      .object({
        state: z.string(),
      })
      .optional(),
    mp4_support: z.string().optional(),
    max_resolution_tier: z.string().optional(),
    master_access: z.string().optional(),
    ingest_type: z.string().optional(),
    encoding_tier: z.string().optional(),
    created_at: z.number().optional(),
    test: z.boolean().optional(),
  }),
});

export class MuxWebhookDto extends createZodDto(MuxWebhookSchema) {}
