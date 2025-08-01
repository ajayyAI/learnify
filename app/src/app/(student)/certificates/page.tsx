import BackdropGradient from '@/components/global/backdrop-gradient';
import { PageHeader } from '@/components/global/page-header';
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
    <>
      <BackdropGradient
        container="fixed inset-0 overflow-hidden -z-10"
        className="mt-10 ml-10 h-[420px] w-[420px] opacity-30"
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="My Certificates"
          description="View and download your course completion certificates"
        />

        <HydrationBoundary state={dehydratedState}>
          <CertificateList fallback={<EmptyCertificates />} />
        </HydrationBoundary>
      </div>
    </>
  );
}
