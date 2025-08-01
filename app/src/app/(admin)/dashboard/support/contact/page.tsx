import { SUPPORT_KEYS } from '@/constants/queries';
import { getAllContactMessages } from '@/services/support-service';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { ContactMessagesContent } from './_components/contact-messages-content';

/**
 * Admin Contact Messages Page
 * Server component with prefetched data for optimal performance
 */
export default async function ContactMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; size?: string }>;
}) {
  const queryClient = getQueryClient();
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';
  const authHeaders = cookie ? { cookie } : undefined;

  // Parse pagination from URL
  const params = await searchParams;
  const page = params.page ? Number.parseInt(params.page, 10) : 1;
  const size = params.size ? Number.parseInt(params.size, 10) : 10;
  const skip = (page - 1) * size;

  // Prefetch contact messages data with authentication headers
  await queryClient.prefetchQuery({
    queryKey: SUPPORT_KEYS.contact.list({ skip, take: size }),
    queryFn: async () => {
      const response = await getAllContactMessages(
        { skip, take: size },
        authHeaders
      );
      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch contact messages');
      }
      return response.data;
    },
  });

  const dehydratedState = dehydrate(queryClient);

  return (
    <HydrationBoundary state={dehydratedState}>
      <ContactMessagesContent initialPage={page} initialSize={size} />
    </HydrationBoundary>
  );
}
