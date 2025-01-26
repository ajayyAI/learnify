import { Footer } from '@/components/footer';
import { Header } from '@/components/header';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import { Cases } from './_components/cases';
import { CTA } from './_components/cta';
import { FAQ } from './_components/faq';
import { Features } from './_components/features';
import { Hero } from './_components/hero';
import { Stats } from './_components/stats';
import { Testimonials } from './_components/testimonials';

const meta = {
  title: 'Learn and Grow',
  description:
    'Learnify is a platform that helps you manage your skills and knowledge.',
};

export const metadata: Metadata = createMetadata(meta);

const Home = () => {
  return (
    <>
      <Header />
      <Hero />
      <Cases />
      <Features />
      <Stats />
      <Testimonials />
      <FAQ />
      <CTA />
      <Footer />
    </>
  );
};

export default Home;
