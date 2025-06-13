import PdfViewer from '@/components/global/pdf-viewer';
import { getCertificateByPublicViewId } from '@/services/certificate-service';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

interface VerifyPageProps {
  params: Promise<{ publicViewId: string }>;
}

export async function generateMetadata({
  params,
}: VerifyPageProps): Promise<Metadata> {
  const { publicViewId } = await params;
  const res = await getCertificateByPublicViewId(publicViewId);
  if (!res.success || !res.data) return {};
  return {
    title: `${res.data.courseTitle} Certificate – Learnify`,
    description: `Certificate of completion for ${res.data.courseTitle} issued to ${res.data.recipientName}.`,
  };
}

export default async function VerifyCertificatePage({
  params,
}: VerifyPageProps) {
  const { publicViewId } = await params;
  const res = await getCertificateByPublicViewId(publicViewId);

  if (!res.success || !res.data) {
    notFound();
  }

  const certificate = res.data;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <h1 className="mb-6 text-center font-bold text-2xl">
        {certificate.courseTitle} Certificate
      </h1>
      <div className="mb-6 overflow-hidden rounded-lg border border-white/10 shadow-md">
        <PdfViewer
          fileUrl={certificate.publicPdfUrl ?? certificate.pdfUrl ?? ''}
          className="aspect-[1/1.414] w-full"
        />
      </div>
      <p className="text-center text-muted-foreground text-sm">
        Issued to{' '}
        <span className="font-medium">{certificate.recipientName}</span> –
        Serial #{certificate.serialNumber}
      </p>
    </div>
  );
}
