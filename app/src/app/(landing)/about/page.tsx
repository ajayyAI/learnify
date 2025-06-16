import { FeedbackCard } from '@/components/global/feedback/feedback-card';
import { AccessibleIcon } from '@/icons/accessible-icon';
import { createMetadata } from '@/lib/seo/metadata';
import type { Metadata } from 'next';
import { AboutHeader } from './components/about-header';
import { ImageGallery } from './components/image-gallery';

export const metadata: Metadata = createMetadata({
  title: 'About Us | Learnify - The Future of Learning',
  description:
    'Discover Learnify - an innovative learning platform built by industry leaders to deliver transformative education experiences',
  openGraph: {
    images: [
      {
        url: '/og-image-1.png',
        width: 1200,
        height: 630,
        alt: 'About Learnify - The Future of Learning',
      },
    ],
  },
});

const AboutPage = () => {
  return (
    <section className="py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <AboutHeader
          title="Redefining Online Education"
          description="Learnify is on a mission to bridge the gap between traditional education and the skills needed in today's fast-paced digital world. We're building the most engaging and effective learning platform for the next generation of professionals."
        />

        <ImageGallery
          mainImage={{
            src: '/images/abstract-fantasy-man.webp',
            alt: 'The future of learning with Learnify',
          }}
          secondaryContent={{
            title: 'Why We Started Learnify',
            description:
              'After years in the education and tech industries, we saw a critical need for a learning platform that combines cutting-edge technology with proven teaching methodologies. Learnify is our answer to the evolving needs of modern learners.',
            icon: 'Lightbulb',
          }}
          breakout={{
            src: '/logo.png',
            alt: 'Learnify Logo',
            title: 'Start Learning Today',
            description:
              'Explore our growing library of courses and begin your learning journey with Learnify.',
            buttonText: 'Browse Courses',
            buttonUrl: '/courses',
          }}
        />

        <div className="mt-16 grid gap-6 md:grid-cols-2">
          <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-8 backdrop-blur-sm transition-all hover:from-primary/10 hover:to-muted/40">
            <div className="relative z-10 flex h-full flex-col gap-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <AccessibleIcon label="Mission">
                  <path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0" />
                  <path d="M9 12h6" />
                  <path d="M12 9v6" />
                </AccessibleIcon>
              </div>
              <div className="space-y-3">
                <h2 className="font-semibold text-2xl">Our Mission</h2>
                <p className="text-muted-foreground">
                  To create a learning ecosystem where anyone can acquire
                  in-demand skills through immersive, practical education that
                  evolves with the job market. We're not just teaching
                  skills—we're building careers and transforming lives.
                </p>
              </div>
            </div>
            {/* Decorative elements */}
            <div className="-right-16 -top-16 absolute h-48 w-48 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110" />
            <div className="-bottom-12 -left-12 absolute h-36 w-36 rounded-full bg-primary/5 blur-3xl transition-all duration-500 group-hover:scale-110" />
          </div>

          <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-8 backdrop-blur-sm transition-all hover:from-primary/10 hover:to-muted/40">
            <div className="relative z-10 flex h-full flex-col gap-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <AccessibleIcon label="Vision">
                  <path d="m22 12-7.5-7.5-5 5L2 4" />
                  <path d="m16 6 5 5-5 5" />
                  <path d="M8 12H2" />
                </AccessibleIcon>
              </div>
              <div className="space-y-3">
                <h2 className="font-semibold text-2xl">Our Vision</h2>
                <p className="text-muted-foreground">
                  We envision a future where geographical and financial barriers
                  no longer limit access to world-class education. Through
                  innovative technology and community-driven learning, we're
                  creating pathways to economic opportunity for millions
                  worldwide.
                </p>
              </div>
            </div>
            {/* Decorative elements */}
            <div className="-right-16 -top-16 absolute h-48 w-48 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110" />
            <div className="-bottom-12 -left-12 absolute h-36 w-36 rounded-full bg-primary/5 blur-3xl transition-all duration-500 group-hover:scale-110" />
            <div className="-right-8 -translate-y-1/2 absolute top-1/2 h-24 w-24 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110" />
          </div>
        </div>

        <div className="mt-16">
          <FeedbackCard />
        </div>
      </div>
    </section>
  );
};

export default AboutPage;
