import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';
import { Cases } from './components/cases';
import { CTA } from './components/cta';
import { FAQ } from './components/faq';
import { Features } from './components/features';
import { Hero } from './components/hero';
import { Stats } from './components/stats';
import { Testimonials } from './components/testimonials';
import { Header } from '@/app/components/header';
import { Footer } from '@/app/components/footer';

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
