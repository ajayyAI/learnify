'use client';

import type { EditCourseFormValues } from '@/app/(routes)/admin/courses/[courseId]/course-schema';
import { NumberInput } from '@/components/number-input';
import { Card } from '@learnify/design-system/components/ui/card';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import type { UseFormReturn } from 'react-hook-form';

interface PricingProps {
  form: UseFormReturn<EditCourseFormValues>;
}

export function Pricing({ form }: PricingProps) {
  const mainPriceRaw = form.watch('price');
  const discountPriceRaw = form.watch('discountPrice');

  // Ensure that we're comparing numbers:
  const mainPrice = Number(mainPriceRaw);
  const discountPrice = Number(discountPriceRaw);

  const discountPercentage =
    mainPrice && discountPrice
      ? Math.round(((mainPrice - discountPrice) / mainPrice) * 100)
      : 0;

  // Validate discount: if discountPrice is provided (non-zero), it should be less than or equal to mainPrice.
  const isDiscountValid =
    discountPriceRaw !== null && discountPriceRaw !== undefined
      ? discountPrice <= mainPrice
      : true;

  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div className="flex flex-col gap-6 md:flex-row md:gap-8">
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel className="text-base">Course Price</FormLabel>
                <FormControl>
                  <NumberInput
                    prefix="₹"
                    placeholder="0.00"
                    min={0}
                    step={0.01}
                    value={field.value}
                    onChange={(value: number | null) => {
                      field.onChange(value);
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="discountPrice"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel className="flex items-center justify-between text-base">
                  <span>Discount Price</span>
                  {discountPercentage > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2 py-1 font-medium text-emerald-600 text-xs">
                      {discountPercentage}% off
                    </span>
                  )}
                </FormLabel>
                <FormControl>
                  <NumberInput
                    prefix="₹"
                    placeholder="0.00"
                    min={0}
                    step={0.01}
                    error={!isDiscountValid}
                    success={Boolean(discountPrice) && isDiscountValid}
                    value={field.value}
                    onChange={(value: number | null) => {
                      field.onChange(value);
                    }}
                  />
                </FormControl>
                {!isDiscountValid && (
                  <p className="mt-2 text-destructive text-sm">
                    Discount price must be less than course price
                  </p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </Card>
  );
}
