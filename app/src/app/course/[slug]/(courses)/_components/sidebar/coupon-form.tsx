'use client';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { type AppliedCoupon, validateCoupon } from './coupon-action';

const couponSchema = z.object({
  code: z
    .string()
    .min(1, 'Coupon code is required')
    .min(3, 'Coupon code must be at least 3 characters')
    .max(20, 'Coupon code must be less than 20 characters')
    .regex(
      /^[A-Z0-9]+$/,
      'Coupon code must contain only uppercase letters and numbers'
    ),
});

type CouponFormData = z.infer<typeof couponSchema>;

interface CouponFormProps {
  onApplyCoupon?: (coupon: AppliedCoupon) => void;
  onRemoveCoupon?: () => void;
  appliedCoupon?: AppliedCoupon | null;
  disabled?: boolean;
  className?: string;
}

export function CouponForm({
  onApplyCoupon,
  onRemoveCoupon,
  appliedCoupon,
  disabled = false,
  className,
}: CouponFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<CouponFormData>({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      code: '',
    },
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
  });

  const onSubmit = async (data: CouponFormData) => {
    if (disabled) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await validateCoupon(data.code.toUpperCase());
      if (!res.ok) {
        setError(res.message);
        return;
      }
      onApplyCoupon?.(res.coupon);
      form.reset();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to apply coupon';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const _handleRemoveCoupon = () => {
    onRemoveCoupon?.();
    setError(null);
    form.reset();
  };

  if (appliedCoupon) {
    return null;
  }

  return (
    <div className={cn('space-y-3', className)}>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
          <div className="flex gap-2">
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormControl>
                    <Input
                      placeholder="Enter coupon code"
                      {...field}
                      disabled={disabled || isLoading}
                      className="uppercase"
                      onBlur={field.onBlur}
                      onChange={(e) => {
                        field.onChange(e.target.value.toUpperCase());
                        setError(null);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              disabled={disabled || isLoading || !form.formState.isValid}
              className="w-[100px] justify-center"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Apply'
              )}
            </Button>
          </div>
        </form>
      </Form>

      {error && (
        <Alert className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/30">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500 dark:text-red-400" />
            <AlertDescription className="text-red-700 dark:text-red-200">
              {error}
            </AlertDescription>
          </div>
        </Alert>
      )}
    </div>
  );
}
