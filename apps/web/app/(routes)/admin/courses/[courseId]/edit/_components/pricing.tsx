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
  const mainPrice = form.watch('price');
  const discountPrice = form.watch('discountPrice');

  const discountPercentage =
    mainPrice && discountPrice
      ? Math.round(((mainPrice - discountPrice) / mainPrice) * 100)
      : 0;

  const isDiscountValid = discountPrice
    ? mainPrice
      ? discountPrice <= mainPrice
      : false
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
                    onChange={(value) => field.onChange(value ?? 0)}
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
                    onChange={(value) => field.onChange(value ?? 0)}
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
