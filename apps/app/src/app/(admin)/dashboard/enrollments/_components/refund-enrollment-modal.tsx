'use client';

import { ENROLLMENT_KEYS } from '@/constants/queries';
import { initiateRefund } from '@/services/payment-service';
import type { EnrolledCourseWithDetails } from '@/types';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@learnify/design-system/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { useQueryClient } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

/**
 * Form schema for refund validation
 */
const refundFormSchema = z.object({
  reason: z
    .string()
    .min(10, { message: 'Reason must be at least 10 characters' })
    .max(500, { message: 'Reason must not exceed 500 characters' }),
  amount: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        const num = Number.parseFloat(val);
        return !Number.isNaN(num) && num > 0;
      },
      { message: 'Amount must be a positive number' }
    ),
});

type RefundFormValues = z.infer<typeof refundFormSchema>;

interface RefundEnrollmentModalProps {
  enrollment: EnrolledCourseWithDetails;
  id?: string;
}

export function RefundEnrollmentModal({
  enrollment,
  id,
}: RefundEnrollmentModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const queryClient = useQueryClient();

  const form = useForm<RefundFormValues>({
    resolver: zodResolver(refundFormSchema),
    defaultValues: {
      reason: '',
      amount: '',
    },
  });

  const onSubmit = async (values: RefundFormValues) => {
    setIsSubmitting(true);

    try {
      if (!enrollment.payment?.id) {
        throw new Error('No payment information found for this enrollment');
      }

      const paymentId = enrollment.payment.id;

      const refundData = {
        reason: values.reason,
        ...(values.amount ? { amount: Number(values.amount) } : {}),
      };

      const response = await initiateRefund(paymentId, refundData);

      if (!response.success) {
        throw new Error(response.error || 'Failed to process refund');
      }
      queryClient.invalidateQueries({
        queryKey: ENROLLMENT_KEYS.lists(),
      });

      setIsOpen(false);
      form.reset();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to process refund'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          id={id}
          variant="ghost"
          size="icon"
          className="hidden"
          aria-label="Refund enrollment"
        >
          <CreditCard className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Issue Refund</DialogTitle>
          <DialogDescription>
            Issue a refund for the enrollment in &quot;{enrollment.course.title}
            &quot;
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason for Refund</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Please provide a detailed reason for the refund"
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    This will be recorded in the system for audit purposes.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Processing...' : 'Issue Refund'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
