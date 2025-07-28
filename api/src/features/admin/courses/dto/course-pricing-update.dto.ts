import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const CoursePricingUpdateSchema = z
  .object({
    price: z
      .number()
      .min(0, { message: 'Price must be a positive number' })
      .optional(),
    salePrice: z
      .number()
      .min(0, { message: 'Sale price must be a positive number' })
      .optional()
      .nullable(),
    salePriceEndDate: z.coerce.date().optional().nullable(),
  })
  .strict()
  .refine(
    (data) => {
      // Sale price validation: only for paid courses with active sale prices
      if (
        data.price !== undefined &&
        data.salePrice !== undefined &&
        data.salePrice !== null &&
        data.price > 0
      ) {
        return data.salePrice < data.price;
      }
      return true;
    },
    {
      message: 'Sale price must be less than regular price',
      path: ['salePrice'],
    },
  )
  .refine(
    (data) => {
      // Future date validation: only when sale price and end date are both present
      if (
        data.salePrice !== undefined &&
        data.salePrice !== null &&
        data.salePrice > 0 &&
        data.salePriceEndDate
      ) {
        return new Date(data.salePriceEndDate) > new Date();
      }
      return true;
    },
    {
      message: 'Sale end date must be in the future',
      path: ['salePriceEndDate'],
    },
  )
  .refine(
    (data) => {
      // Business rule: free courses cannot have sale pricing
      if (data.price === 0) {
        return (
          (data.salePrice === undefined || data.salePrice === null) &&
          (data.salePriceEndDate === undefined ||
            data.salePriceEndDate === null)
        );
      }
      return true;
    },
    {
      message: 'Free courses cannot have sale pricing',
      path: ['salePrice'],
    },
  );

export class CoursePricingUpdateDto extends createZodDto(
  CoursePricingUpdateSchema,
) {}
