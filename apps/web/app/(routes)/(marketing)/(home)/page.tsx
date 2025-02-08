import { Footer } from '@/components/footer';
import { Header } from '@/components/header';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import { BentoFeatures } from './_components/bento-features';
import { Cases } from './_components/cases';
import { CTA } from './_components/cta';
import { FAQ } from './_components/faq';
import { Hero } from './_components/hero';
import { LearningPath } from './_components/learning-path';
import { Stats } from './_components/stats';
import { Testimonials } from './_components/testimonials';

const meta = {
  title: 'Learn and Grow',
  description:
    'Learnify is a platform that helps you manage your skills and knowledge.',
};

export const metadata: Metadata = createMetadata(meta);

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center">
      <Header />
      <div className="flex w-full flex-col items-center">
        <Hero />
        <BentoFeatures />
        <LearningPath />
        <Cases />
        <Stats />
        <Testimonials />
        <FAQ />
        <CTA />
      </div>
      <Footer />
    </main>
  );
}
