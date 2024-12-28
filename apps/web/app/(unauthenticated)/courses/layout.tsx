import { Header } from '@/components/header';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

const meta = {
  title: 'Explore Courses',
  description: 'Discover and enroll in our wide range of professional courses.',
};

export const metadata: Metadata = createMetadata(meta);

interface CoursesLayoutProps {
  children: ReactNode;
}

export default function CoursesLayout({ children }: CoursesLayoutProps) {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-gradient-to-b from-background to-muted/20 pt-6">
        {children}
      </main>
    </>
  );
}
