import { CERTIFICATE_KEYS } from '@/constants/queries';
import { getUserCertificates } from '@/services/certificate-service';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { CertificateList } from './_components/certificate-list';
import { EmptyCertificates } from './_components/empty-certificates';

export const metadata = {
  title: 'My Certificates',
  description: 'View and download your course completion certificates',
};

/**
 * Certificates Page
 * Displays a list of certificates the current user has earned
 * Uses server-side data prefetching for optimal performance
 */
export default async function CertificatesPage() {
  const queryClient = getQueryClient();

  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';
  const certificatesQueryKey = CERTIFICATE_KEYS.lists();

  await queryClient.prefetchQuery({
    queryKey: certificatesQueryKey,
    queryFn: async () => {
      const response = await getUserCertificates({ headers: { cookie } });

      if (!response.success || !response.data) {
        throw new Error(response.error ?? 'Failed to fetch certificates');
      }

      return response.data;
    },
  });

  const dehydratedState = dehydrate(queryClient);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-semibold text-2xl">My Certificates</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          View and download your course completion certificates
        </p>
      </div>

      <HydrationBoundary state={dehydratedState}>
        <CertificateList fallback={<EmptyCertificates />} />
      </HydrationBoundary>
    </div>
  );
}
