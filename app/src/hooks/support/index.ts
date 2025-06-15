import { toast } from '@/components/ui/sonner';
import type {
  ContactFormData,
  FeedbackFormData,
} from '@/services/support-service';
import { submitContactForm, submitFeedback } from '@/services/support-service';
import { useMutation } from '@tanstack/react-query';

/**
 * Hook for submitting contact form
 */
export const useContactForm = ({
  onSuccess,
}: { onSuccess?: () => void } = {}) => {
  const { mutate: submitContact, isPending: isSubmittingContact } = useMutation(
    {
      mutationFn: (data: ContactFormData) =>
        submitContactForm(data).then((r) => {
          if (!r.success)
            throw new Error(r.error ?? 'Error submitting contact form');
          return r.data;
        }),
      onSuccess: () => {
        toast.success('Your message has been sent successfully!');
        if (onSuccess) onSuccess();
      },
      onError: (error) => {
        toast.error(
          error instanceof Error
            ? error.message
            : 'Failed to submit contact form'
        );
      },
    }
  );

  return { submitContact, isSubmittingContact };
};

/**
 * Hook for submitting feedback
 */
export const useFeedback = ({ onSuccess }: { onSuccess?: () => void } = {}) => {
  const { mutate: submitFeedbackForm, isPending: isSubmittingFeedback } =
    useMutation({
      mutationFn: (data: FeedbackFormData) =>
        submitFeedback(data).then((r) => {
          if (!r.success)
            throw new Error(r.error ?? 'Error submitting feedback');
          return r.data;
        }),
      onSuccess: () => {
        toast.success('Your feedback has been submitted successfully!');
        if (onSuccess) onSuccess();
      },
      onError: (error) => {
        toast.error(
          error instanceof Error ? error.message : 'Failed to submit feedback'
        );
      },
    });

  return { submitFeedbackForm, isSubmittingFeedback };
};
