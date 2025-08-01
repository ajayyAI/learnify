import { toast } from '@/components/ui/sonner';
import { SUPPORT_KEYS } from '@/constants/queries';
import type {
  ContactFormData,
  FeedbackFormData,
} from '@/services/support-service';
import {
  getAllContactMessages,
  getAllFeedback,
  markContactMessageAsRead,
  markFeedbackAsRead,
  submitContactForm,
  submitFeedback,
} from '@/services/support-service';
import type {
  ContactMessage,
  ContactMessagesResponse,
  Feedback,
  FeedbackResponse,
  SupportQueryParams,
} from '@/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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

/**
 * Hook for fetching all contact messages (admin only)
 */
export const useGetAllContactMessages = (params?: SupportQueryParams) => {
  return useQuery<ContactMessagesResponse, Error>({
    queryKey: SUPPORT_KEYS.contact.list(
      (params as Record<string, unknown>) || {}
    ),
    queryFn: async () => {
      const response = await getAllContactMessages(params);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch contact messages');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};

/**
 * Hook for fetching all feedback submissions (admin only)
 */
export const useGetAllFeedback = (params?: SupportQueryParams) => {
  return useQuery<FeedbackResponse, Error>({
    queryKey: SUPPORT_KEYS.feedback.list(
      (params as Record<string, unknown>) || {}
    ),
    queryFn: async () => {
      const response = await getAllFeedback(params);
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch feedback');
      }
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
};

/**
 * Hook for marking a contact message as read
 */
export const useMarkContactMessageAsRead = () => {
  const queryClient = useQueryClient();

  return useMutation<ContactMessage, Error, string>({
    mutationFn: (id: string) =>
      markContactMessageAsRead(id).then((r) => {
        if (!r.success || !r.data)
          throw new Error(r.error ?? 'Failed to mark message as read');
        return r.data;
      }),
    onSuccess: (_data) => {
      // Invalidate and refetch contact messages
      queryClient.invalidateQueries({
        queryKey: SUPPORT_KEYS.contact.all(),
      });
      toast.success('Message marked as read');
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Failed to mark message as read'
      );
    },
  });
};

/**
 * Hook for marking feedback as read
 */
export const useMarkFeedbackAsRead = () => {
  const queryClient = useQueryClient();

  return useMutation<Feedback, Error, string>({
    mutationFn: (id: string) =>
      markFeedbackAsRead(id).then((r) => {
        if (!r.success || !r.data)
          throw new Error(r.error ?? 'Failed to mark feedback as read');
        return r.data;
      }),
    onSuccess: (_data) => {
      // Invalidate and refetch feedback
      queryClient.invalidateQueries({
        queryKey: SUPPORT_KEYS.feedback.all(),
      });
      toast.success('Feedback marked as read');
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Failed to mark feedback as read'
      );
    },
  });
};
