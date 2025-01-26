import { Card } from '@learnify/design-system/components/ui/card';
import { cn } from '@learnify/design-system/lib/utils';
import {
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  Layers,
  Trophy,
} from 'lucide-react';
import { Section } from './shared/section';

const LEARNING_STEPS = [
  {
    title: 'Choose Your Path',
    description:
      'Select from our curated learning paths designed by industry experts',
    icon: Compass,
    position: 'left',
  },
  {
    title: 'Learn Core Concepts',
    description: 'Master fundamental concepts through interactive lessons',
    icon: BookOpen,
    position: 'right',
  },
  {
    title: 'Practice with Projects',
    description: 'Apply your knowledge by building real-world projects',
    icon: Code2,
    position: 'left',
  },
  {
    title: 'Get Expert Review',
    description: 'Receive feedback from experienced mentors',
    icon: CheckCircle2,
    position: 'right',
  },
  {
    title: 'Build Portfolio',
    description: 'Create a compelling portfolio of your work',
    icon: Layers,
    position: 'left',
  },
  {
    title: 'Earn Certificate',
    description: 'Get certified and showcase your achievements',
    icon: Trophy,
    position: 'right',
  },
] as const;

export const LearningPath = () => {
  return (
    <Section variant="bento" bentoLayout>
      <div className="container relative mx-auto flex flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        <div className="flex max-w-3xl flex-col items-center justify-center">
          <div className="group inline-flex items-center rounded-2xl bg-orange-500/10 px-4 py-2 transition-all duration-300 hover:bg-orange-500/15">
            <Compass className="mr-2 h-5 w-5 text-orange-500 transition-transform duration-300 group-hover:scale-110" />
            <span className="bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text font-medium text-base text-transparent">
              Learning Journey
            </span>
          </div>
          <div className="space-y-3">
            <h2 className="font-bold text-3xl tracking-tight sm:text-4xl md:text-5xl">
              Your Path to
              <span className="relative ml-2 bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">
                Success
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
            <p className="mx-auto max-w-2xl text-gray-400/90 sm:text-lg">
              Follow our structured learning path to achieve your goals
            </p>
          </div>
        </div>

        <div className="relative mt-16 w-full max-w-5xl">
          {/* Timeline Line */}
          <div className="-translate-x-1/2 absolute top-0 left-1/2 h-full w-px bg-gradient-to-b from-orange-500/20 via-orange-500/10 to-transparent" />

          {/* Steps */}
          <div className="space-y-12 sm:space-y-16">
            {LEARNING_STEPS.map((step) => (
              <div
                key={step.title}
                className={cn('relative flex items-center gap-8', {
                  'flex-row-reverse text-right': step.position === 'right',
                })}
              >
                {/* Line Connector */}
                <div className="-translate-y-1/2 absolute top-1/2 left-1/2 h-px w-8 bg-orange-500/20" />

                {/* Icon */}
                <div className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-1/2">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/10 to-orange-600/10 sm:h-14 sm:w-14">
                    <step.icon className="h-6 w-6 text-orange-500 sm:h-7 sm:w-7" />
                  </div>
                </div>

                {/* Content */}
                <Card
                  className={cn(
                    'group w-[calc(50%-3rem)] overflow-hidden rounded-3xl border-orange-500/10 bg-orange-500/[0.02] p-6 transition-all duration-500 hover:bg-orange-500/[0.03] sm:p-8',
                    step.position === 'right' ? 'ml-auto' : 'mr-auto'
                  )}
                >
                  <div className="relative">
                    <div className="-z-10 absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(249,115,22,0.05),transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                    <h3 className="bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text font-semibold text-transparent text-xl sm:text-2xl">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-gray-400/90 sm:mt-3 sm:text-lg">
                      {step.description}
                    </p>
                  </div>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
};
