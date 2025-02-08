import { Card } from '@learnify/design-system/components/ui/card';
import { cn } from '@learnify/design-system/lib/utils';
import { Brain, Code2, Compass, Lightbulb, Users2, Video } from 'lucide-react';
import { Section } from './shared/section';

const BENTO_FEATURES = [
  {
    title: 'Interactive Learning',
    description:
      'Learn by doing with hands-on exercises and real-time feedback',
    icon: Brain,
    gradient: 'from-orange-500 to-orange-600',
    size: 'large',
  },
  {
    title: 'Expert-Led Courses',
    description: 'Learn from industry experts and experienced practitioners',
    icon: Users2,
    gradient: 'from-orange-500 to-orange-600',
    size: 'small',
  },
  {
    title: 'Video Tutorials',
    description: 'High-quality video content with practical demonstrations',
    icon: Video,
    gradient: 'from-orange-500 to-orange-600',
    size: 'small',
  },
  {
    title: 'Guided Projects',
    description: 'Build real-world projects with step-by-step guidance',
    icon: Compass,
    gradient: 'from-orange-500 to-orange-600',
    size: 'small',
  },
  {
    title: 'Live Coding',
    description: 'Interactive coding sessions with real-time mentorship',
    icon: Code2,
    gradient: 'from-orange-500 to-orange-600',
    size: 'small',
  },
  {
    title: 'Smart Learning Path',
    description: 'Personalized learning journey tailored to your goals',
    icon: Lightbulb,
    gradient: 'from-orange-500 to-orange-600',
    size: 'large',
  },
] as const;

export const BentoFeatures = () => {
  return (
    <Section variant="bento" bentoLayout>
      <div className="container relative mx-auto flex flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        <div className="flex max-w-3xl flex-col items-center justify-center">
          <div className="group inline-flex items-center rounded-2xl bg-orange-500/10 px-4 py-2 transition-all duration-300 hover:bg-orange-500/15">
            <Lightbulb className="mr-2 h-5 w-5 text-orange-500 transition-transform duration-300 group-hover:scale-110" />
            <span className="bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text font-medium text-base text-transparent">
              Why Choose Us
            </span>
          </div>
          <h2 className="mt-6 font-bold text-3xl tracking-tight sm:text-4xl md:text-5xl">
            Transform Your Career with
            <span className="relative ml-2 bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">
              Expert Guidance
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
          </h2>
          <p className="mt-4 max-w-2xl text-gray-400/90 sm:mt-6 sm:text-lg">
            Explore our most popular courses and start your learning journey
            today
          </p>
        </div>

        <div className="mt-16 grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BENTO_FEATURES.map((feature) => (
            <Card
              key={feature.title}
              className={cn(
                'group relative overflow-hidden rounded-3xl border-orange-500/10 bg-orange-500/[0.02] p-8 transition-all duration-500 hover:bg-orange-500/[0.03]',
                feature.size === 'large' && 'lg:col-span-2'
              )}
            >
              <div className="-z-10 absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(249,115,22,0.05),transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

              <div className="flex h-full flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/10 to-orange-600/10 sm:h-16 sm:w-16">
                  <feature.icon className="h-7 w-7 text-orange-500 transition-transform duration-300 group-hover:scale-110 sm:h-8 sm:w-8" />
                </div>
                <h3 className="mt-6 bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text font-semibold text-transparent text-xl sm:text-2xl">
                  {feature.title}
                </h3>
                <p className="mt-3 text-gray-400/90 sm:text-lg">
                  {feature.description}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </Section>
  );
};
