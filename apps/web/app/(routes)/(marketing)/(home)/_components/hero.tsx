'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { cn } from '@learnify/design-system/lib/utils';
import { ArrowRight, Code, Rocket, Users } from 'lucide-react';
import Link from 'next/link';
import { Section } from './shared/section';

const HERO_STATS = [
  { label: 'Active Learners', value: '50K+' },
  { label: 'Expert Instructors', value: '100+' },
  { label: 'Course Completion', value: '92%' },
] as const;

export const Hero = () => {
  return (
    <Section variant="bento" bentoLayout gradientPosition="top">
      <div className="container relative mx-auto flex flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        {/* Main Content */}
        <div className="flex max-w-3xl flex-col items-center justify-center">
          <div
            className="group inline-flex w-fit items-center rounded-2xl bg-orange-500/10 px-4 py-2 transition-all duration-300 hover:bg-orange-500/15"
            role="presentation"
          >
            <Rocket
              className="mr-2 h-5 w-5 text-orange-500 transition-transform duration-300 group-hover:scale-110"
              aria-hidden="true"
            />
            <span className="bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text font-medium text-base text-transparent">
              The Future of Learning
            </span>
          </div>

          <h1 className="mt-6 font-bold text-4xl tracking-tight sm:mt-8 sm:text-5xl md:text-6xl lg:text-7xl">
            Master the Skills
            <span className="relative mt-2 block bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent sm:mt-3">
              That Shape Tomorrow
              <svg
                className="-bottom-2 absolute left-0 w-full"
                height="8"
                viewBox="0 0 300 8"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M1 5.5C71.6307 0.166667 142.261 0.166667 212.892 5.5C283.523 10.8333 354.154 10.8333 424.785 5.5"
                  stroke="url(#gradient)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient
                    id="gradient"
                    x1="0"
                    y1="0"
                    x2="300"
                    y2="0"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#f97316" />
                    <stop offset="1" stopColor="#ea580c" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-base text-gray-400/90 sm:mt-8 sm:text-lg md:text-xl lg:text-2xl">
            Join a community of innovators and learn from industry experts.
            Transform your career with cutting-edge skills.
          </p>

          <div className="mt-8 flex w-full flex-col gap-4 sm:mt-10 sm:flex-row sm:justify-center">
            <Button
              asChild
              size="lg"
              className={cn(
                'group h-14 bg-gradient-to-r from-orange-500 to-orange-600 px-8 font-medium text-base',
                'hover:from-orange-600 hover:to-orange-700 focus-visible:ring-orange-500',
                'transition-all duration-300',
                'rounded-2xl',
                'sm:w-auto'
              )}
            >
              <Link href="/courses">
                Get Started Now
                <ArrowRight
                  className="ml-2 h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Button>

            <Button
              asChild
              size="lg"
              variant="outline"
              className={cn(
                'group h-14 border-orange-500/20 px-8 font-medium text-base',
                'hover:bg-orange-500/5 focus-visible:ring-orange-500',
                'transition-all duration-300',
                'rounded-2xl',
                'sm:w-auto'
              )}
            >
              <Link href="/about">
                Learn More
                <ArrowRight
                  className="ml-2 h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>
        </div>

        {/* Stats Card */}
        <Card className="mt-16 w-full max-w-4xl overflow-hidden rounded-3xl border-orange-500/10 bg-orange-500/[0.02] backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-center gap-8 p-8">
            {HERO_STATS.map((stat, index) => (
              <div
                key={stat.label}
                className={cn('flex-1 text-center', {
                  'border-orange-500/10 border-r':
                    index !== HERO_STATS.length - 1,
                })}
              >
                <div className="bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text font-bold text-3xl text-transparent sm:text-4xl">
                  {stat.value}
                </div>
                <div className="mt-1 text-gray-400/90 text-sm sm:text-base">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Feature Cards */}
        <div className="mt-16 grid w-full max-w-4xl grid-cols-1 gap-6 sm:grid-cols-2">
          <Card className="group overflow-hidden rounded-3xl border-orange-500/10 bg-orange-500/[0.02] p-6 transition-all duration-500 hover:bg-orange-500/[0.04] md:p-8">
            <div className="flex h-full flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/10 to-orange-600/10 sm:h-14 sm:w-14">
                <Code className="h-6 w-6 text-orange-500 transition-transform duration-300 group-hover:scale-110 sm:h-7 sm:w-7" />
              </div>
              <h3 className="mt-4 bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text font-semibold text-transparent text-xl sm:mt-6 sm:text-2xl">
                Live Projects
              </h3>
              <p className="mt-2 text-gray-400/90 sm:mt-3 sm:text-lg">
                Build real-world projects with expert guidance
              </p>
            </div>
          </Card>

          <Card className="group overflow-hidden rounded-3xl border-orange-500/10 bg-orange-500/[0.02] p-6 transition-all duration-500 hover:bg-orange-500/[0.04] md:p-8">
            <div className="flex h-full flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/10 to-orange-600/10 sm:h-14 sm:w-14">
                <Users className="h-6 w-6 text-orange-500 transition-transform duration-300 group-hover:scale-110 sm:h-7 sm:w-7" />
              </div>
              <h3 className="mt-4 bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text font-semibold text-transparent text-xl sm:mt-6 sm:text-2xl">
                Community
              </h3>
              <p className="mt-2 text-gray-400/90 sm:mt-3 sm:text-lg">
                Learn and grow with like-minded peers
              </p>
            </div>
          </Card>
        </div>
      </div>
    </Section>
  );
};
