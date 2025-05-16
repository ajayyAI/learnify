import { PaymentCelebrationProvider } from '@/providers/payment-celebration-provider';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import type React from 'react';

interface CourseLayoutProps {
  children: React.ReactNode;
}

export const metadata: Metadata = createMetadata({
  title: 'Online courses - Build Skills. Gain Confidence. Unlock Potential',
  description: 'Explore premium AI-powered courses to upskill your career',
  keywords: [
    'AI courses',
    'online learning',
    'skill development',
    'professional growth',
  ],
  openGraph: {
    images: [
      {
        url: '/og-image-1.png',
        width: 1200,
        height: 630,
        alt: 'learnify Courses',
      },
    ],
  },
});

const CoursePageLayout = ({ children }: CourseLayoutProps) => {
  return (
    <div className="flex min-h-screen flex-col">
      <PaymentCelebrationProvider>
        <main>{children}</main>
      </PaymentCelebrationProvider>
    </div>
  );
};

export default CoursePageLayout;
