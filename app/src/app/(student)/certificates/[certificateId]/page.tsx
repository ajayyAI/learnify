import { CERTIFICATE_KEYS } from '@/constants/queries';
import { getCertificateById } from '@/services/certificate-service';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CertificateDetail } from './_components/certificate-detail';

export const metadata = {
  title: 'Certificate - Learnify',
  description: 'View your course completion certificate',
};

export default async function CertificateDetailPage({
  params,
}: {
  params: Promise<{ certificateId: string }>;
}) {
  const { certificateId } = await params;
  const queryClient = getQueryClient();

  // Get the cookie header for authentication
  const hdr = await headers();
  const cookie = hdr.get('cookie') ?? '';

  try {
    // Prefetch certificate data on the server
    await queryClient.prefetchQuery({
      queryKey: CERTIFICATE_KEYS.detail(certificateId),
      queryFn: async () => {
        const response = await getCertificateById(certificateId, {
          headers: { cookie },
        });

        if (!response.success || !response.data) {
          throw new Error(response.error ?? 'Failed to fetch certificate');
        }

        return response.data;
      },
    });

    const dehydratedState = dehydrate(queryClient);

    return (
      <HydrationBoundary state={dehydratedState}>
        <CertificateDetail certificateId={certificateId} />
      </HydrationBoundary>
    );
  } catch (_error) {
    notFound();
  }
}
